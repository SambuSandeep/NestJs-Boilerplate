import type { ArgumentsHost } from '@nestjs/common';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';

import { HttpExceptionFilter } from '@common/filters/http-exception.filter';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let response: {
    status: jest.Mock;
    json: jest.Mock;
  };
  let responseBody: unknown;
  let request: Partial<Request>;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
    responseBody = undefined;

    response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn((body: unknown) => {
        responseBody = body;
      }),
    };

    request = {
      path: '/api/auth/register',
    };
  });

  function execute(exception: unknown): void {
    const host = {
      switchToHttp: () => ({
        getResponse: () => response as unknown as Response,
        getRequest: () => request as Request,
      }),
    } as ArgumentsHost;

    filter.catch(exception, host);
  }

  it('returns a structured validation error', () => {
    execute(new BadRequestException(['email must be an email']));

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 400,
        message: 'Validation failed',
        errors: ['email must be an email'],
        path: '/api/auth/register',
      }),
    );
  });

  it('preserves the message of an ordinary bad request', () => {
    execute(new BadRequestException('Invalid request'));

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'Invalid request',
      }),
    );
  });

  it.each([
    [new UnauthorizedException(), 401],
    [new ForbiddenException(), 403],
    [new NotFoundException(), 404],
  ])('preserves HTTP status %i', (exception, statusCode) => {
    execute(exception);

    expect(response.status).toHaveBeenCalledWith(statusCode);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode,
      }),
    );
  });

  it('does not expose unexpected internal error details', () => {
    const error = new Error('Sensitive database connection details');
    const loggerSpy = jest.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);

    execute(error);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 500,
        message: 'Internal server error',
      }),
    );

    expect(JSON.stringify(responseBody)).not.toContain('Sensitive database connection details');

    expect(loggerSpy).toHaveBeenCalled();
    loggerSpy.mockRestore();
  });

  it('includes a timestamp and request path in every response', () => {
    execute(new NotFoundException());

    expect(responseBody).toEqual(
      expect.objectContaining({
        timestamp: expect.any(String) as string,
        path: '/api/auth/register',
      }),
    );

    const body = responseBody as Record<string, unknown>;

    expect(Number.isNaN(Date.parse(body['timestamp'] as string))).toBe(false);
  });
});
