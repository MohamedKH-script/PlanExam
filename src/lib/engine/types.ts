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
export type PlanInput = {
    subjects: Subject[];
    availability: AvailabilitySlot[];
    today: Date;
}
export type Candidate = {
    subject: Subject;
    score: number;
    count: number
};

export type SessionStatus= "PLANNED" | "DONE" | "MISSED";

export type ExistingSession = PlannedSession & {
    id: string;
    status: SessionStatus;
}

export type ReplanInput =PlanInput & {
    existing: ExistingSession[]
};

export type ReplanResult = {
    kept:ExistingSession[],
    created: PlannedSession[]
}