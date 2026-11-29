import React from 'react';
import {
  Check,
  User,
  Bell,
  Home,
  Loader2,
  Flower,
  type LucideIcon,
} from "lucide-react";

import { Google } from "./icons/google";

export type Icon = LucideIcon;

export const Icons = {
  spinner: Loader2,
  check: Check,
  user: User,
  bell: Bell,
  home: Home,
  garden: Flower,
  google: Google,
} as const;

export { Google } from './icons/google';
