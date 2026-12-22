// Shared by the serverless handler and the optional local migration.
export function validConfig(base,key,email){
  return typeof base==="string" && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)
    && typeof key==="string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
    && typeof email==="string" && /^[^\s@]+@[^\s@]+$/.test(email) && email===email.toLowerCase();
}

const allowed=/^(shelves|yoru-books|recentBooks|lastEdition|readerPrefs|palette|samplePage|watchList|progress-[a-f0-9-]{36}|activity-[a-f0-9-]{36})$/;
export function validState(data){
  return !!data && typeof data==="object" && !Array.isArray(data)
    && Object.entries(data).every(([key,value])=>allowed.test(key)&&typeof value==="string");
}
