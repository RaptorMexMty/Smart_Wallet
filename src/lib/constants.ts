"use client";

import type { Account } from "./types";

export const externalAccount: Account = {
  id: "external-account-info",
  name: "Cuenta Externa (Informativa)",
  balance: 0,
  type: "externa",
  color: "#9E9E9E",
  icon: "Info",
  status: "active",
  createdBy: "system",
};
