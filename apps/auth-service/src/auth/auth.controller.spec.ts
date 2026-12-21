import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: jest.fn<(...args: any[]) => any>(),
    login: jest.fn<(...args: any[]) => any>(),
    refresh: jest.fn<(...args: any[]) => any>(),
    logout: jest.fn<(...args: any[]) => any>(),
    getMe: jest.fn<(...args: any[]) => any>(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should register a user', async () => {
    const dto = {
      email: 'test@example.com',
      password: 'password123',
    };

    const expectedResult = {
      id: 'user-1',
      email: 'test@example.com',
    };

    mockAuthService.register.mockResolvedValue(expectedResult);

    const result = await controller.register(dto as any);

    expect(result).toEqual(expectedResult);
    expect(mockAuthService.register).toHaveBeenCalledWith(dto);
    expect(mockAuthService.register).toHaveBeenCalledTimes(1);
  });

  it('should login a user', async () => {
    const dto = {
      email: 'test@example.com',
      password: 'password123',
    };

    const expectedResult = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: {
        id: 'user-1',
        email: 'test@example.com',
      },
    };

    mockAuthService.login.mockResolvedValue(expectedResult);

    const result = await controller.login(dto as any);

    expect(result).toEqual(expectedResult);
    expect(mockAuthService.login).toHaveBeenCalledWith(dto);
    expect(mockAuthService.login).toHaveBeenCalledTimes(1);
  });

  it('should refresh tokens', async () => {
    const dto = {
      refreshToken: 'valid-refresh-token',
    };

    const expectedResult = {
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    };

    mockAuthService.refresh.mockResolvedValue(expectedResult);

    const result = await controller.refresh(dto as any);

    expect(result).toEqual(expectedResult);
    expect(mockAuthService.refresh).toHaveBeenCalledWith(dto);
    expect(mockAuthService.refresh).toHaveBeenCalledTimes(1);
  });
  it('should logout a user', async () => {
    const dto = {
      refreshToken: 'valid-refresh-token',
    };

    const expectedResult = {
      message: 'Logged out successfully',
    };

    mockAuthService.logout.mockResolvedValue(expectedResult);

    const result = await controller.logout(dto as any);

    expect(result).toEqual(expectedResult);
    expect(mockAuthService.logout).toHaveBeenCalledWith(dto);
    expect(mockAuthService.logout).toHaveBeenCalledTimes(1);
  });
  it('should return the current user profile', async () => {
    const userId = 'user-1';

    const req = {
      user: {
        userId,
      },
    };

    const expectedResult = {
      id: userId,
      email: 'test@example.com',
      firstName: 'Nazar',
    };

    mockAuthService.getMe.mockResolvedValue(expectedResult);

    const result = await controller.getMe(req as any);

    expect(result).toEqual(expectedResult);
    expect(mockAuthService.getMe).toHaveBeenCalledWith(userId);
    expect(mockAuthService.getMe).toHaveBeenCalledTimes(1);
  });
});
