import { priorityScore, daysUntilExam } from "./priority";
import { buildWindows, splitIntoBlocks } from "./slots";
import { fillBlocks, utcMidnight, MS_PER_DAY } from "./schedule";
import type {ReplanInput, ReplanResult, ExistingSession, Candidate, Subject, TimeWindow} from "./types";

function isKept(session:ExistingSession , cutoff:Date):boolean{
    if(session.status !== "PLANNED" || session.start < cutoff){
        return true;
    }
    return false;
}
function getCount(subject: Subject , sessions:ExistingSession[]) :number{
    return sessions.filter((session) => session.subjectId === subject.id).length;
}

function overlaps(a:TimeWindow , b:TimeWindow) : boolean{
    return a.start < b.end && b.start < a.end;
}

export function replanFuture({subjects , availability , today , existing}:ReplanInput):ReplanResult{
    const cutoff = new Date(utcMidnight(today)+MS_PER_DAY);
    const kept = existing.filter((session)=> isKept(session,cutoff));
    const committed = kept.filter((session) => session.status !== "MISSED")
        .sort((a,b)=>a.start.getTime() - b.start.getTime());
    const candidates: Candidate[] = subjects
        .map((subject) => ({ subject, score: priorityScore(subject, today), count: getCount(subject , committed) }))
        .filter((c) => c.score > 0);
    if(candidates.length === 0 || availability.length === 0){return {kept ,created:[]}}

    const lastExam = Math.max(...candidates.map((c) => utcMidnight(c.subject.examDate)));
    const lastDay = new Date(lastExam - MS_PER_DAY);
    if(daysUntilExam(lastDay , cutoff) < 0) return {kept ,created:[]}
    const blocks = buildWindows(availability , cutoff , lastDay).flatMap(splitIntoBlocks);
    const freeBlocks = blocks.filter((block)=> !kept.some((session) => overlaps(block,session)))
    const created = fillBlocks(candidates , freeBlocks , committed);
    return {kept ,created}
}