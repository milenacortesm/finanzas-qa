import type { Request } from "express";

export type JwtPayload = {
  userId: string;
  householdId: string;
  email: string;
};

export type AuthRequest = Request & {
  auth?: JwtPayload;
};
