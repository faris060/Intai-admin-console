import { NextRequest, NextResponse } from 'next/server'
import { getDatabase } from '@/lib/database'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { logLogin, logLogout, logAudit } from '@/lib/audit'

// Demo mode flag - set to false for production
const DEMO_MODE = false

export async function POST(request: NextRequest) {
  try {
    const { username, password, rememberMe } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: 'Username and password are required' },
        { status: 400 }
      )
    }

    // Query database for user
    const db = getDatabase()
    const userQuery = await db.query(
      'SELECT id, username, password_hash, role, email, is_active, failed_login_attempts, account_locked_until FROM admin_users WHERE username = $1',
      [username]
    )

    if (userQuery.rows.length === 0) {
      // Log failed attempt for unknown user
      await logLogin(request, '', username, false, 'Invalid credentials');

      return NextResponse.json(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    const user = userQuery.rows[0]

    // Check if user is active
    if (!user.is_active) {
      await logLogin(request, user.id, user.username, false, 'Account disabled');
      return NextResponse.json(
        { success: false, error: 'Account is disabled' },
        { status: 401 }
      )
    }

    // Check if account is locked
    if (user.account_locked_until && new Date(user.account_locked_until) > new Date()) {
      const lockExpires = new Date(user.account_locked_until);
      const remainingMinutes = Math.ceil((lockExpires.getTime() - Date.now()) / 60000);

      await logLogin(request, user.id, user.username, false, 'Account locked');
      return NextResponse.json(
        { success: false, error: `Account is locked. Please try again in ${remainingMinutes} minutes.` },
        { status: 401 }
      )
    }

    // Verify password using bcrypt
    const isValidPassword = await bcrypt.compare(password, user.password_hash)

    if (!isValidPassword) {
      // Increment failed login attempts
      const newFailedAttempts = (user.failed_login_attempts || 0) + 1;
      let lockUntil = null;
      let lockMessage = '';

      if (newFailedAttempts >= 5) {
        // Lock account for 30 minutes
        const lockDate = new Date();
        lockDate.setMinutes(lockDate.getMinutes() + 30);
        lockUntil = lockDate.toISOString();
        lockMessage = ' Account locked for 30 minutes.';
      }

      await db.query(
        'UPDATE admin_users SET failed_login_attempts = $1, account_locked_until = $2 WHERE id = $3',
        [newFailedAttempts, lockUntil, user.id]
      )

      // Log failed login attempt
      await logLogin(
        request,
        user.id,
        user.username,
        false,
        `Invalid password.${lockMessage} (Attempt ${newFailedAttempts})`
      );

      return NextResponse.json(
        { success: false, error: `Invalid credentials.${lockMessage}` },
        { status: 401 }
      )
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        username: user.username,
        role: user.role,
        email: user.email
      },
      process.env.JWT_SECRET || 'your-secret-key',
      {
        expiresIn: rememberMe ? '30d' : '8h'
      }
    )

    // Update last login timestamp and reset failed attempts
    await db.query(
      'UPDATE admin_users SET last_login_at = CURRENT_TIMESTAMP, failed_login_attempts = 0, account_locked_until = NULL WHERE id = $1',
      [user.id]
    )

    // Log successful login
    await logLogin(request, user.id, user.username, true);

    // Create response with token
    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        email: user.email
      },
      token
    })

    // Set HTTP-only cookie for token
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: rememberMe ? 30 * 24 * 60 * 60 : 8 * 60 * 60 // 30 days or 8 hours
    })

    return response

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Get token to identify user before logging out
    const token = request.cookies.get('token')?.value

    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'your-secret-key'
        ) as any

        // Log logout event
        await logLogout(request, decoded.userId, decoded.username);
      } catch (err) {
        // Token might be invalid or expired, but we still proceed with logout
        console.error('Error verifying token during logout:', err)
      }
    }

    // Logout - clear the token cookie
    const response = NextResponse.json({
      success: true,
      message: 'Logout successful'
    })

    response.cookies.set('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0
    })

    return response

  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}