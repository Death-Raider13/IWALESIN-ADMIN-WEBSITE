import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase';
import { Timestamp } from 'firebase-admin/firestore';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      firstName,
      lastName,
      email,
      phoneNumber,
      address,
      dateOfBirth,
      dateJoined,
      nin,
      nextOfKin,
      nextOfKinPhone,
      nextOfKinNin,
      profilePhotoUrl,
      cardNumber,
      defaultPassword,
    } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !cardNumber || !defaultPassword) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create Firebase Auth user using Admin SDK
    const userRecord = await adminAuth.createUser({
      email,
      password: defaultPassword,
      displayName: `${firstName} ${lastName}`,
    });

    // Create Firestore user document
    await adminDb.collection('users').doc(userRecord.uid).set({
      uid: userRecord.uid,
      cardNumber,
      firstName,
      lastName,
      email,
      phoneNumber,
      address,
      dateOfBirth,
      dateJoined: Timestamp.fromDate(new Date(dateJoined)),
      nin,
      nextOfKin,
      nextOfKinPhone,
      nextOfKinNin,
      status: 'active',
      role: 'member',
      savingsBalance: 0,
      sharesBalance: 0,
      loanBalance: 0,
      depositsBalance: 0,
      profilePhotoUrl: profilePhotoUrl || '',
    });

    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      cardNumber,
      message: 'Member created successfully',
    });
  } catch (error: any) {
    console.error('Error creating member:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create member' },
      { status: 500 }
    );
  }
}
