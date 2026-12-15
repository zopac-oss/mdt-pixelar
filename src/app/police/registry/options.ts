import { fullName, type Directory } from "@/lib/data";

export const citizenOptions = (dir: Directory) => dir.citizens.map((c) => ({ id: c.id, name: fullName(c) }));
