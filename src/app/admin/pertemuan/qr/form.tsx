"use client";

import { useActionState, useState } from "react";
import { btnCls, inputCls } from "../../ui";
import { submitQr } from "./actions";

type Choice = {id:string; name:string};
export function QrMeetingForm({groups,types,requestId,today}: {groups:(Choice & {type:string})[];types:Choice[];requestId:string;today:string}) {
  const [mode,setMode] = useState("type");
  const [state,submit,pending] = useActionState(submitQr,{message:""});
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState<string[]>([]);
  const query = search.trim().toLocaleLowerCase("id");
  const visible = groups.filter(g => (g.name + " " + g.type).toLocaleLowerCase("id").includes(query));
  const visibleIds = new Set(visible.map(g => g.id));
  return <form action={submit} className="grid max-w-2xl gap-4">
    <input type="hidden" name="requestId" value={requestId}/>
    <label className="grid gap-1">Nama pertemuan<input name="title" className={inputCls} maxLength={200} required /></label>
    <fieldset className="grid gap-2"><legend className="mb-2 font-medium">Peserta pertemuan</legend>
      <label className="flex items-center gap-2"><input type="radio" name="mode" value="type" checked={mode==="type"} onChange={() => setMode("type")} />Semua grup aktif dalam satu tipe</label>
      <label className="flex items-center gap-2"><input type="radio" name="mode" value="groups" checked={mode==="groups"} onChange={() => setMode("groups")} />Pilih grup tertentu</label>
      {mode==="type" ? <label className="grid gap-1">Tipe grup<select className={inputCls} name="typeId" required defaultValue="">
        <option value="">Pilih tipe</option>{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        : <>
          <label className="grid gap-1">Cari nama atau tipe grup<input type="search" className={inputCls} value={search}
            onChange={event => setSearch(event.target.value)} /></label>
          <p className="text-sm" aria-live="polite">{selected.length ? `${selected.length} grup dipilih` : "Belum ada grup dipilih."}</p>
          {selected.filter(id => !visibleIds.has(id)).map(id => <input key={id} type="hidden" name="groupId" value={id} />)}
          <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-300 p-2">
            {visible.map(g => <label className="flex items-center gap-2 p-2" key={g.id}>
              <input type="checkbox" name="groupId" value={g.id} checked={selected.includes(g.id)} onChange={event => {
                const checked = event.target.checked;
                setSelected(ids => checked ? [...ids,g.id] : ids.filter(id => id !== g.id));
              }} />{g.name} · {g.type}
            </label>)}
            {!visible.length && <p>{groups.length ? "Tidak ada grup yang cocok dengan pencarian." : "Belum ada grup aktif."}</p>}
          </div>
        </>}
    </fieldset>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="grid gap-1">Tanggal WIB<input type="date" name="date" className={inputCls} defaultValue={today} required /></label>
      <label className="grid gap-1">Jam buka WIB<input type="time" name="opens" className={inputCls} required /></label>
      <label className="grid gap-1">Jam tutup WIB<input type="time" name="closes" className={inputCls} required /></label>
    </div>
    <label className="flex items-center gap-2"><input name="counted" type="checkbox" defaultChecked />Hitung dalam laporan semester</label>
    <button className={btnCls+" justify-self-start"} disabled={pending}>{pending ? "Membuat sesi…" : "Buat pertemuan dan kode QR"}</button>
    {state.message && <p role="alert" className="text-red-800">{state.message}</p>}
  </form>;
}
