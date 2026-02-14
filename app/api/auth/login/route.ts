import { NextRequest, NextResponse } from 'next/server';
import { getUserByCardNumber } from '@/lib/firestore';
import { adminDb, adminAuth } from '@/lib/firebase';

export async function POST(request: NextRequest) {
  try {
    const { identifier, password } = await request.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Identifier and password are required' },
        { status: 400 }
      );
    }

    let email = identifier;
    let userData: any = null;

    // If identifier is not an email, try to find user by card number
    if (!identifier.includes('@')) {
      // Validate card number format (YYYY-IWALESIN-XXX)
      const cardPattern = /^\d{4}-IWALESIN-\d{3}$/;
      if (!cardPattern.test(identifier)) {
        return NextResponse.json(
          { error: 'Invalid card number format. Use: YYYY-IWALESIN-XXX (e.g., 2026-IWALESIN-001)' },
          { status: 400 }
        );
      }

      console.log('Looking up card number:', identifier);
      try {
        const user = await getUserByCardNumber(identifier);
        console.log('User lookup result:', user ? 'Found' : 'Not found');
        if (!user) {
          return NextResponse.json(
            { error: 'Card number not found' },
            { status: 404 }
          );
        }
        console.log('Found email for card number:', user.email);
        email = user.email;
        userData = user;
      } catch (lookupError: any) {
        console.error('Error looking up card number:', lookupError);
        return NextResponse.json(
          { error: 'Error looking up card number: ' + lookupError.message },
          { status: 500 }
        );
      }
    }

    // Authenticate using Firebase REST API
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Firebase API key not configured' },
        { status: 500 }
      );
    }

    const firebaseAuthUrl = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`;
    
    console.log('Authenticating with Firebase REST API for email:', email);
    
    const authResponse = await fetch(firebaseAuthUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
    });

    const authData = await authResponse.json();

    if (!authResponse.ok) {
      console.error('Firebase auth error:', authData);
      let errorMessage = 'Authentication failed';
      
      if (authData.error?.message === 'INVALID_PASSWORD') {
        errorMessage = 'Invalid email or password';
      } else if (authData.error?.message === 'EMAIL_NOT_FOUND') {
        errorMessage = 'User not found';
      } else if (authData.error?.message === 'USER_DISABLED') {
        errorMessage = 'User account is disabled';
      } else if (authData.error?.message === 'INVALID_EMAIL') {
        errorMessage = 'Invalid email format';
      }
      
      return NextResponse.json(
        { error: errorMessage },
        { status: 401 }
      );
    }

    const uid = authData.localId;
    const idToken = authData.idToken;
    const refreshToken = authData.refreshToken;

    // If we don't have userData yet (logged in with email), fetch it from Firestore using admin SDK
    if (!userData) {
      try {
        const usersRef = adminDb.collection('users');
        const snapshot = await usersRef.where('email', '==', email).limit(1).get();
        
        if (!snapshot.empty) {
          const doc = snapshot.docs[0];
          userData = { id: doc.id, ...doc.data() };
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        // Continue anyway, we have the user authenticated
      }
    }

    // Create custom token for client-side authentication
    let customToken: string;
    try {
      customToken = await adminAuth.createCustomToken(uid);
      console.log('Custom token created for user:', uid);
    } catch (error) {
      console.error('Error creating custom token:', error);
      return NextResponse.json(
        { error: 'Failed to create authentication token' },
        { status: 500 }
      );
    }

    console.log('Authentication successful for:', email);

    return NextResponse.json({
      success: true,
      token: customToken,
      idToken,
      refreshToken,
      user: {
        uid,
        email,
        displayName: userData?.fullName || 'Admin User',
        phoneNumber: userData?.phoneNumber || '',
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    
    return NextResponse.json(
      { error: 'Login failed. Please try again.' },
      { status: 500 }
    );
  }
}
