import { inputCls } from "../ui";
import { ChangeForm } from "./change-form";
import { Reason } from "./shared";

type Props = {
  expanded?: boolean;
  group: {id:string;name:string;active:boolean;officerCount:number};
  person: {profileId:string;name:string;member:boolean;officer:boolean;status:string};
  destinations: {id:string;name:string;active:boolean;typeName:string}[]; admin:boolean;
};

function ConfirmLast() {
  return <label className="rounded bg-amber-50 p-2 text-amber-900"><input type="checkbox" name="confirmLast" /> Saya mengonfirmasi bahwa grup dapat kehilangan pengurus aktif terakhir.</label>;
}

export function MemberControls({group, person, destinations, admin, expanded}: Props) {
  const fields = {groupId:group.id, profileId:person.profileId};
  const last = person.officer && person.status === "Aktif" && group.officerCount === 1;
  const targets = destinations.filter(g => g.active && g.id !== group.id);
  return <details open={expanded}><summary className="admin-disclosure">Kelola {person.name}</summary>
    <div className="mt-3 grid min-w-52 gap-5">
      {group.active && !person.member && <ChangeForm action="addMember" fields={fields} button="Jadikan anggota"><Reason /></ChangeForm>}
      {person.member && <ChangeForm action="setStatus" fields={fields} button="Simpan status">
        <label>Status keanggotaan<select name="status" defaultValue={person.status} className={inputCls}>
          {["Aktif","Cuti","Lulus","Nonaktif"].map(s => <option key={s}>{s}</option>)}</select></label>
        {person.officer && (admin ? <label><input type="checkbox" name="endOfficer" /> Akhiri penugasan pengurus jika perubahan status memengaruhi akses pengurus</label> : <p>Perubahan yang mencabut akses pengurus memerlukan Super Admin.</p>)}
        {admin && last && <ConfirmLast />}<Reason />
      </ChangeForm>}
      {person.member && person.status === "Aktif" && targets.length > 0 && <ChangeForm action="moveMember" fields={fields} button="Pindahkan anggota"
          confirm={"Pindahkan keanggotaan " + person.name + " dari " + group.name + "?"}>
        <label>Grup tujuan<select required name="destinationId" defaultValue="" className={inputCls}><option value="" disabled>Pilih tujuan</option>
          {targets.map(g => <option key={g.id} value={g.id}>{g.name} · {g.typeName}</option>)}</select></label>
        {person.officer && (admin ? <label><input type="checkbox" name="endOfficer" /> Sekaligus akhiri tugas pengurus di grup asal</label> : <p>Penugasan pengurus tetap berlaku di grup asal.</p>)}
        {admin && last && <ConfirmLast />}<Reason />
      </ChangeForm>}
      {admin && ((group.active && (!person.member || person.status === "Aktif")) || person.officer) && <ChangeForm action="setOfficer" fields={{...fields,active:String(!person.officer)}}
        button={person.officer ? "Lepas penugasan pengurus" : "Tetapkan pengurus"}>
        {last && <ConfirmLast />}<Reason />
      </ChangeForm>}
    </div>
  </details>;
}
