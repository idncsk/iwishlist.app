const express = require('express');
const router = express.Router();
const { prisma } = require('../lib/prisma');
const { hashPassword, verifyPassword } = require('../lib/password');
const { generateToken } = require('../lib/jwt');
const { validateBody, signupSchema, signinSchema } = require('../lib/validation');

/**
 * POST /api/auth/signup
 * Create a new user account
 */
router.post('/signup', validateBody(signupSchema), async (req, res) => {
  try {
    const { name, email, password } = req.validatedBody;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User with this email already exists'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      }
    });

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      name: user.name
    });

    res.status(201).json({
      message: 'User created successfully',
      user,
      token
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * POST /api/auth/signin
 * Authenticate user and return JWT token
 */
router.post('/signin', validateBody(signinSchema), async (req, res) => {
  try {
    const { email, password } = req.validatedBody;

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        createdAt: true,
      }
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      name: user.name
    });

    // Remove password from response
    const userWithoutPassword = { ...user };
    delete userWithoutPassword.password;

    res.json({
      message: 'Signed in successfully',
      user: userWithoutPassword,
      token
    });

  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({
      error: 'Internal server error'
    });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh JWT token (for future implementation)
 */
router.post('/refresh', async (req, res) => {
  res.status(501).json({
    error: 'Token refresh not implemented yet'
  });
});

/**
 * POST /api/auth/logout
 * Logout user (for future implementation with token blacklisting)
 */
router.post('/logout', async (req, res) => {
  res.json({
    message: 'Logged out successfully'
  });
});

module.exports = router;
