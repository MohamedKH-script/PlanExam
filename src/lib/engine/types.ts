export type Subject = {
    id: string;
    name: string;
    coefficient: number;
    difficulty: number; // 1 to 5
    examDate: Date;
};

export type AvailabilitySlot = {
    dayOfWeek: number; // 0=Monday.. 6=Sunday
    startMinutes: number;
    endMinutes: number;
}

export type TimeWindow = {
    start: Date;
    end: Date;
}

export type PlannedSession = {
    subjectId: string;
    start: Date;
    end : Date;
}