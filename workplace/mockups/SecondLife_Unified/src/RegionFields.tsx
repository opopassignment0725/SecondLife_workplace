import { Field, TextInput } from "./ui";
import { STATES } from "./region";
export function RegionFields({city,state,onCity,onState,error}:{city:string;state:string;onCity:(v:string)=>void;onState:(v:string)=>void;error?:string}) {
  return <div><div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <TextInput label="City / Area" placeholder="e.g. Setapak" required maxLength={118} value={city} onChange={e=>onCity(e.target.value)} error={error} />
    <Field label="State / Federal Territory">{a=><select {...a} required value={state} onChange={e=>onState(e.target.value)}><option value="">Select state</option>{STATES.map(s=><option key={s} value={s}>{s}</option>)}</select>}</Field>
  </div><p className="mt-2 text-xs text-slate-500">Shown publicly to buyers. Do not enter your full street address.</p></div>;
}
