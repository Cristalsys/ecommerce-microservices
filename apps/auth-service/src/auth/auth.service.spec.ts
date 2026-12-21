import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';

import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn<(...args: any[]) => any>(),
      create: jest.fn<(...args: any[]) => any>(),
      update: jest.fn<(...args: any[]) => any>(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn<(...args: any[]) => any>(),
    verifyAsync: jest.fn<(...args: any[]) => any>(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'password123',
        firstName: 'John',
        lastName: 'Doe',
      };

      const createdUser = {
        id: 'user-1',
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        createdAt: new Date(),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue(createdUser);

      const result = await service.register(dto);

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: dto.email },
      });

      expect(mockPrismaService.user.create).toHaveBeenCalledTimes(1);

      const createCall = mockPrismaService.user.create.mock.calls[0][0];

      expect(createCall.data.email).toBe(dto.email);
      expect(createCall.data.firstName).toBe(dto.firstName);
      expect(createCall.data.lastName).toBe(dto.lastName);

      expect(await argon2.verify(createCall.data.password, dto.password)).toBe(
        true,
      );

      expect(result).toEqual(createdUser);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'test@example.com',
      });

      await expect(
        service.register({
          email: 'test@example.com',
          password: 'password123',
          firstName: 'John',
          lastName: 'Doe',
        }),
      ).rejects.toThrow('Email already registered');

      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login successfully and return tokens', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'password123',
      };

      const user = {
        id: 'user-1',
        email: dto.email,
        password: await argon2.hash(dto.password),
        firstName: 'John',
        lastName: 'Doe',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(user);

      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');

      mockPrismaService.user.update.mockResolvedValue({
        ...user,
        refreshTokenHash: 'hashed-refresh-token',
      });

      const result = await service.login(dto);

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: dto.email },
      });

      expect(mockJwtService.signAsync).toHaveBeenCalledTimes(2);

      expect(mockPrismaService.user.update).toHaveBeenCalledTimes(1);

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
        },
      });
    });

    it('should throw UnauthorizedException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'unknown@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow('Invalid email or password');

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if password is incorrect', async () => {
      const user = {
        id: 'user-1',
        email: 'test@example.com',
        password: await argon2.hash('correct-password'),
        firstName: 'John',
        lastName: 'Doe',
      };

      mockPrismaService.user.findUnique.mockResolvedValue(user);

      await expect(
        service.login({
          email: 'test@example.com',
          password: 'wrong-password',
        }),
      ).rejects.toThrow('Invalid email or password');

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('should refresh tokens successfully', async () => {
      const refreshToken = 'valid-refresh-token';

      const user = {
        id: 'user-1',
        refreshTokenHash: await argon2.hash(refreshToken),
      };

      mockJwtService.verifyAsync.mockResolvedValue({
        sub: user.id,
      });

      mockPrismaService.user.findUnique.mockResolvedValue(user);

      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');

      mockPrismaService.user.update.mockResolvedValue({
        ...user,
        refreshTokenHash: 'new-refresh-token-hash',
      });

      const result = await service.refresh({ refreshToken });

      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: user.id },
      });

      expect(mockPrismaService.user.update).toHaveBeenCalledTimes(1);

      expect(result).toEqual({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });
    });

    it('should throw UnauthorizedException if refresh token is invalid', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      await expect(
        service.refresh({ refreshToken: 'invalid-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.findUnique).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if user does not exist or has no refresh token hash', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 'user-1',
      });

      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.refresh({ refreshToken: 'valid-refresh-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if refresh token hash does not match', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 'user-1',
      });

      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        refreshTokenHash: await argon2.hash('another-refresh-token'),
      });

      await expect(
        service.refresh({ refreshToken: 'valid-refresh-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });
  });
  describe('logout', () => {
    it('should logout successfully', async () => {
      const refreshToken = 'valid-refresh-token';

      const user = {
        id: 'user-1',
        refreshTokenHash: await argon2.hash(refreshToken),
      };

      mockJwtService.verifyAsync.mockResolvedValue({
        sub: user.id,
      });

      mockPrismaService.user.findUnique.mockResolvedValue(user);

      mockPrismaService.user.update.mockResolvedValue({
        ...user,
        refreshTokenHash: null,
      });

      const result = await service.logout({ refreshToken });

      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: user.id },
      });

      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: user.id },
        data: { refreshTokenHash: null },
      });

      expect(result).toEqual({
        message: 'Logout successful',
      });
    });

    it('should throw UnauthorizedException if refresh token is invalid', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      await expect(
        service.logout({ refreshToken: 'invalid-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.findUnique).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if user does not exist', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 'user-1',
      });

      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.logout({ refreshToken: 'valid-refresh-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if refresh token hash does not match', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 'user-1',
      });

      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'user-1',
        refreshTokenHash: await argon2.hash('another-refresh-token'),
      });

      await expect(
        service.logout({ refreshToken: 'valid-refresh-token' }),
      ).rejects.toThrow('Invalid refresh token');

      expect(mockPrismaService.user.update).not.toHaveBeenCalled();
    });
  });

  describe('getMe', () => {
    it('should return user profile', async () => {
      const userId = 'user-1';

      const user = {
        id: userId,
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        createdAt: new Date(),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(user);

      const result = await service.getMe(userId);

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
        },
      });

      expect(result).toEqual(user);
    });

    it('should throw UnauthorizedException if user does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(service.getMe('unknown-user')).rejects.toThrow(
        'User not found',
      );
    });
  });
});
