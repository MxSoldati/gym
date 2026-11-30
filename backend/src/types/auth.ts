import { RowDataPacket } from 'mysql2/promise';
import { PublicUser, User } from './models';

export interface UserRow extends RowDataPacket, User {}

export interface PublicUserRow extends RowDataPacket, PublicUser {}

export interface LoginResult {
  token: string;
  user: PublicUser;
}
