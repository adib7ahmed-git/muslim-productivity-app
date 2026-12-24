import type { Level, School, Standing } from "@/lib/learn/types";

export const LEVEL_NAMES: Record<Level, string> = { simple: "Simple", detailed: "Detailed", classical: "Classical" };
export const STANDINGS: Record<Standing, string> = { agreed: "Agreed", majority: "View of the majority", disputed: "Scholars differ" };
export const SCHOOLS: Record<School, string> = { hanafi: "Hanafi", maliki: "Maliki", shafii: "Shafi'i", hanbali: "Hanbali" };
