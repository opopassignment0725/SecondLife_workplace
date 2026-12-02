export const STATES = ["Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan", "Pahang", "Penang", "Perak", "Perlis", "Sabah", "Sarawak", "Selangor", "Terengganu", "Kuala Lumpur", "Labuan", "Putrajaya"];
export function splitRegion(value?: string | null) {
  const text = (value ?? "").trim().replace(/\uFF0C/g, ",");
  const parts = text.split(",").map(x=>x.trim());
  const state = STATES.find(s=>s.toLowerCase()===parts[parts.length-1].toLowerCase()) ?? "";
  return {city: state ? parts.slice(0,-1).join(", ") : text, state};
}
export const joinRegion = (city:string,state:string) => city.trim() + ", " + state.trim();
export function regionError(city:string,state:string) {
  if(!city.trim())return "Enter your city or area.";
  if(/[,\uFF0C]/.test(city))return "Enter only the city or area here; select the state separately.";
  if(!STATES.includes(state))return "Select your state or federal territory.";
  if(Array.from(joinRegion(city,state)).length>120)return "City and state together must be 120 characters or fewer.";
  return "";
}
