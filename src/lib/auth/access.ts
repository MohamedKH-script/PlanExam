import type {Session} from "./session";
const PROTECTED_PREFIXES = ["/dashboard", "/planning", "/verification", "/manual-entry","availability", "/profile"];
const ADMIN_PREFIX = "/admin";
const GUEST_ONLY_PATHS = ["/login", "/signup"];

export type AccessDecision = {type:"next"} | {type: "redirect" , to:string}

function matches(pathname:string , prefix: string):boolean{
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function decideAccess(pathname: string , session: Session | null):AccessDecision{
    if(matches(pathname , ADMIN_PREFIX)){
        if(!session) return {type:"redirect" , to:"/login"};
        if (session.role !== "ADMIN") return {"type":"redirect" , to:"/dashboard"};
        return {type:"next"}
    }
    if(PROTECTED_PREFIXES.some((prefix)=>matches(pathname , prefix))){
        return session ? {type:"next"} : {type:"redirect" , to:"/login"};
    }

    if(GUEST_ONLY_PATHS.some((path)=>matches(pathname , path))){
        if(!session)return {type:"next"};
        return {type:"redirect" , to:session.role === "ADMIN" ? "/admin/users" : "/dashboard"};
    }
    return {type:"next"};

}