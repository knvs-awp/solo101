import type { Request } from 'express';
import { bad_request } from './errors.js';

type body = Record<string, unknown>;

export function body_of(request: Request): body {
  const value: unknown = request.body;
  if (value === undefined) {
    return {};
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new bad_request('request body must be a json object');
  }
  return value as body;
}

export function required_text(source: body, field: string, max_length: number): string {
  const value = source[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new bad_request(`${field} is required`);
  }
  if (value.length > max_length) {
    throw new bad_request(`${field} must be at most ${max_length} characters`);
  }
  return value.trim();
}

// null clears the field, and missing or blank text is treated as null
export function nullable_text(source: body, field: string, max_length: number): string | null {
  const value = source[field];
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value !== 'string') {
    throw new bad_request(`${field} must be text or null`);
  }
  if (value.length > max_length) {
    throw new bad_request(`${field} must be at most ${max_length} characters`);
  }
  return value.trim() || null;
}

export function optional_text(source: body, field: string, max_length: number, fallback: string): string {
  return nullable_text(source, field, max_length) ?? fallback;
}

export function one_of<const T extends string>(source: body, field: string, allowed: readonly T[]): T {
  const value = source[field];
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new bad_request(`${field} must be one of ${allowed.join(', ')}`);
  }
  return value as T;
}

export function required_boolean(source: body, field: string): boolean {
  const value = source[field];
  if (typeof value !== 'boolean') {
    throw new bad_request(`${field} must be true or false`);
  }
  return value;
}

// query strings can repeat a key, so only a single text value is accepted
export function query_text(request: Request, field: string): string | undefined {
  const value: unknown = request.query[field];
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || value.length === 0) {
    throw new bad_request(`${field} must be a single value`);
  }
  return value;
}

// express types wildcard params as arrays, while these routes only use single named segments
export function path_param(request: Request, name: string): string {
  const value: unknown = request.params[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new bad_request(`${name} is required in the path`);
  }
  return value;
}

export function nullable_one_of<const T extends string>(source: body, field: string, allowed: readonly T[]): T | null {
  const value = source[field];
  if (value === undefined || value === null) {
    return null;
  }
  return one_of(source, field, allowed);
}

// dates travel as iso 8601 strings
export function required_date(source: body, field: string): Date {
  const value = source[field];
  const date = typeof value === 'string' ? new Date(value) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    throw new bad_request(`${field} must be an iso 8601 date`);
  }
  return date;
}

export function query_date(request: Request, field: string): Date | undefined {
  const value = query_text(request, field);
  if (value === undefined) {
    return undefined;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new bad_request(`${field} must be an iso 8601 date`);
  }
  return date;
}

export function query_number(request: Request, field: string, min: number, max: number): number | undefined {
  const value = query_text(request, field);
  if (value === undefined) {
    return undefined;
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new bad_request(`${field} must be a number between ${min} and ${max}`);
  }
  return number;
}

export function query_one_of<const T extends string>(request: Request, field: string, allowed: readonly T[]): T | undefined {
  const value = query_text(request, field);
  if (value === undefined) {
    return undefined;
  }
  if (!allowed.includes(value as T)) {
    throw new bad_request(`${field} must be one of ${allowed.join(', ')}`);
  }
  return value as T;
}
