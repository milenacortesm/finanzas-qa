export type User = {
  id: string;
  email: string;
  displayName: string;
  role: "ADMIN" | "MEMBER";
};

export type Month = {
  id: string;
  name: string;
  year?: number | null;
  monthNumber?: number | null;
};

export type Entry = {
  id: string;
  owner: "ANA" | "LEO" | "SHARED";
  section: string;
  label: string;
  amount: number | null;
  currency: string;
  notes?: string | null;
  sortOrder: number;
};

export type MonthDetail = Month & { entries: Entry[] };

export type Dashboard = {
  month: { id: string; name: string };
  family: { income: number; household: number; savings: number };
  ana: PersonSummary;
  leo: PersonSummary;
};

export type PersonSummary = {
  income: number;
  taxes: number;
  household: number;
  personal: number;
  savings: number;
};
