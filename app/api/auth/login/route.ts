import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/firebase-client';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { getUserByCardNumber } from '@/lib/firestore';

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
      } catch (lookupError: any) {
        console.error('Error looking up card number:', lookupError);
        return NextResponse.json(
          { error: 'Error looking up card number: ' + lookupError.message },
          { status: 500 }
        );
      }
    }

    // Sign in with Firebase
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    const token = await user.getIdToken();

    return NextResponse.json({
      success: true,
      token,
      user: {
        uid: user.uid,
        email: user.email,
      },
    });
  } catch (error: any) {
    console.error('Login error:', error);
    
    let errorMessage = 'Login failed';
    if (error.code === 'auth/user-not-found') {
      errorMessage = 'User not found';
    } else if (error.code === 'auth/wrong-password') {
      errorMessage = 'Invalid password';
    } else if (error.code === 'auth/invalid-email') {
      errorMessage = 'Invalid email format';
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 401 }
    );
  }
}
