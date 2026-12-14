"use client";
import { useActionState, type ReactNode } from "react";
import { btnCls,btnGhost } from "../ui";
import { editBor } from "./actions";

export function BorForm({fields,button,primary,children}:{
  fields:Record<string,string>; button:string; primary?:boolean; children?:ReactNode;
}) {
  const [state,submit,pending] = useActionState(editBor,{message:"",ok:false});
  return <form action={submit} className="grid gap-2">
    {Object.entries(fields).map(([name,value])=><input type="hidden" key={name} name={name} value={value}/>)}
    {children}
    <button className={(primary ? btnCls : btnGhost)+" justify-self-start"} disabled={pending}>{pending ? "Menyimpan…" : button}</button>
    {state.message && <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-green-800" : "text-red-800"}>{state.message}</p>}
  </form>;
}
