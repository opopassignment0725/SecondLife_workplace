import { NotificationCards } from "../ui";
import { RegionFields } from "../RegionFields";
import { splitRegion, joinRegion, regionError } from "../region";
import { useState } from "react";
import { fmtDate, go, useStore } from "../store";
import type { Address } from "../data";
import {
  Alert,
  Button,
  Card,
  Chip,
  Confirm,
  Icon,
  LinkButton,
  Modal,
  PageTitle,
  TextInput,
  Link,
} from "../ui";

const blank: Address = {
  id: "",
  label: "",
  name: "",
  phone: "",
  fullAddress: "",
  isDefault: false,
};

function AddressForm({ initial, onClose, onSaved }: { initial: Address; onClose: () => void; onSaved: () => void }) {
  const s = useStore();
  const [a, setA] = useState(initial);
  const [e, setE] = useState<Record<string, string>>({});
  const set = (k: keyof Address, v: string | boolean) => setA((x) => ({ ...x, [k]: v }));
  async function save() {
    const er: Record<string, string> = {};
    if (!a.name.trim()) er.name = "Enter the recipient name.";
    if (!/^(\+?60|0)1\d[- ]?\d{7,8}$/.test(a.phone.replace(/\s/g, "")))
      er.phone = "Enter a valid Malaysian mobile number.";
    if (!a.fullAddress.trim() || a.fullAddress.length > 120) er.fullAddress = "Enter the full postal address (maximum 120 characters).";
    setE(er);
    if (Object.keys(er).length) return;
    if(await s.saveAddress(a)) { onClose(); onSaved(); }
  }
  return (
    <Modal
      title={initial.id ? "Edit address" : "Add address"}
      onClose={onClose}
      actions={
        <>
          <Button v="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save address</Button>
        </>
      }
    >
      <div className="space-y-3">
        <TextInput
          label="Recipient name"
          value={a.name}
          onChange={(x) => set("name", x.target.value)}
          error={e.name}
        />
        <TextInput
          label="Mobile number"
          maxLength={30}
          value={a.phone}
          onChange={(x) => set("phone", x.target.value)}
          error={e.phone}
        />
        <TextInput
          label="Full postal address"
          hint="Include street, postcode, city, state and country. Maximum 120 characters."
          maxLength={120}
          value={a.fullAddress}
          onChange={(x) => set("fullAddress", x.target.value)}
          error={e.fullAddress}
        />
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-emerald-700"
            checked={a.isDefault}
            onChange={(x) => set("isDefault", x.target.checked)}
          />
          Use as my default address
        </label>
      </div>
    </Modal>
  );
}

function StartSellingForm({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [location, setLocation] = useState(splitRegion(s.user?.region));
  const [error, setError] = useState("");
  async function submit() {
    const problem = regionError(location.city, location.state);
    setError(problem || "");
    if (problem) return;
    if (await s.startSelling(joinRegion(location.city, location.state))) onClose();
  }
  return <Modal title="Start Selling" onClose={onClose} actions={<>
    <Button v="secondary" onClick={onClose}>Cancel</Button>
    <Button onClick={submit} disabled={s.busy}>Start Selling</Button>
  </>}>
    <p className="mb-4 text-sm text-slate-600">Set your public seller location. You will keep your existing account, purchases and email.</p>
    <RegionFields city={location.city} state={location.state} onCity={city=>setLocation({...location,city})} onState={state=>setLocation({...location,state})} error={error} />
  </Modal>;
}

export function Profile() {
  const s = useStore();
  const [form, setForm] = useState(s.user!);
  const [err, setErr] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<Address | null>(null);
  const [rm, setRm] = useState<Address | null>(null);
  const [deact, setDeact] = useState(false);
  const [selling, setSelling] = useState(false);
  const [location, setLocation] = useState(splitRegion(s.user?.region));
  const buyer = s.account?.role === "BUYER";
  const home = "/" + s.account!.role.toLowerCase();
  const blocking = (s.data?.orders ?? s.orders).filter(o => (o.buyerId === s.actor || o.sellerId === s.actor) && s.isActiveOrder(o));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = "Enter your username.";
    if (s.account?.role === "SELLER" && regionError(location.city,location.state)) er.region = regionError(location.city,location.state);
    setErr(er);
    if (!Object.keys(er).length) {
      await s.updateProfile({...form,region:s.account?.role === "SELLER" ? joinRegion(location.city,location.state) : form.region});
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle title="Profile" sub={s.user!.email} />
      <section aria-labelledby="profile-heading">
          <Card className="p-5">
            <h2 id="profile-heading" className="mb-4 text-lg font-semibold">Profile details</h2>
            <form onSubmit={save} noValidate className="space-y-4">
              <TextInput
                label="Username"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                error={err.name}
              />
              <TextInput
                label="Email"
                value={form.email}
                onChange={e=>setForm({...form,email:e.target.value})}
              />
              {s.account?.role === "SELLER" && <RegionFields city={location.city} state={location.state} onCity={city=>setLocation({...location,city})} onState={state=>setLocation({...location,state})} error={err.region} />}
              {s.account?.role === "SELLER" && !!regionError(splitRegion(s.account.region).city,splitRegion(s.account.region).state) && <Alert tone="warn">Complete your city / area and state before saving. Your existing location is preserved until you save.</Alert>}
              <Button type="submit" disabled={s.busy}>Save changes</Button>
            </form>
          </Card>
      </section>
      {buyer && <section aria-labelledby="selling-heading">
        <Card className="p-5">
          <h2 id="selling-heading" className="text-lg font-semibold">Selling on SecondLife</h2>
          <p className="mt-2 mb-4 text-sm text-slate-600">{s.account?.sellerEnabled ? "Manage your listings and sales using the same account." : "Sell your unused items without creating another account."}</p>
          <Button disabled={s.busy} onClick={() => s.account?.sellerEnabled ? void s.switchWorkspace("SELLER") : setSelling(true)}>
            {s.account?.sellerEnabled ? "Switch to Seller" : "Start Selling"}
          </Button>
        </Card>
      </section>}
      {s.account?.role === "SELLER" && <Card className="p-5">
        <h2 className="text-lg font-semibold">Shopping on SecondLife</h2>
        <Button className="mt-3" disabled={s.busy} onClick={() => void s.switchWorkspace("BUYER")}>Switch to Buyer</Button>
      </Card>}
      {selling && <StartSellingForm onClose={() => setSelling(false)} />}
      <section aria-labelledby="addresses-heading">
        <h2 id="addresses-heading" className="mb-3 text-lg font-semibold">Addresses</h2>
        {buyer ? (
        <div className="space-y-3">
          <Button onClick={() => setEditing(blank)}>
            <Icon n="plus" className="size-4" />
            Add address
          </Button>
          {!s.addresses.length && <p className="text-sm text-slate-600">No saved addresses yet.</p>}
          {s.addresses.map((a) => (
            <Card key={a.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Icon n="pin" className="size-5 text-emerald-700" />
                <span className="font-semibold">{a.label}</span>
                {a.isDefault && <Chip tone="green">Default</Chip>}
              </div>
              <p className="mt-2 text-sm text-slate-700">
                {a.name} · {a.phone}
                <br />
                {a.fullAddress}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {!a.isDefault && (
                  <Button
                    v="secondary"
                    onClick={() => s.setDefaultAddress(a.id)}
                  >
                    Set as default
                  </Button>
                )}
                <Button v="secondary" onClick={() => setEditing(a)}>
                  Edit
                </Button>
                <Button
                  v="ghost"
                  disabled={a.isDefault}
                  onClick={() => setRm(a)}
                  title={a.isDefault ? "Choose another default first" : undefined}
                >
                  Remove
                </Button>
              </div>
              {a.isDefault && s.addresses.length > 1 && (
                <p className="mt-2 text-xs text-slate-600">
                  To remove this address, set another one as default first.
                </p>
              )}
            </Card>
          ))}
        </div>
        ) : <Card className="p-5 text-sm text-slate-600">Shipping addresses are used by buyer accounts.</Card>}
      </section>
      <section aria-labelledby="account-heading">
        <h2 id="account-heading" className="mb-3 text-lg font-semibold">Account</h2>
        <Card className="border-red-200 p-5">
          <h2 className="text-lg font-semibold text-red-800">Deactivate account</h2>
          <p className="mt-1 text-sm text-slate-700">
            Your account will be restricted. An administrator can restore it.
          </p>
          {blocking.length > 0 && (
            <div className="mt-4">
              <Alert tone="warn" title="You can't deactivate yet">
                You have {blocking.length} order{blocking.length > 1 ? "s" : ""} in progress. Finish
                or cancel {blocking.length > 1 ? "them" : "it"} first:
                <ul className="mt-2 list-disc pl-5">
                  {blocking.map((o) => (
                    <li key={o.id}>
                      {(buyer ? o.buyerId : o.sellerId) === s.actor ? (
                        <Link to={buyer ? home + `/order/${o.id}` : home + "/orders"} className="font-semibold underline">{o.id}</Link>
                      ) : <span>{o.id} · {buyer ? "Seller" : "Buyer"} workspace</span>}
                    </li>
                  ))}
                </ul>
              </Alert>
            </div>
          )}
          <Button
            v="danger"
            className="mt-4"
            aria-disabled={blocking.length > 0}
            onClick={() =>
              blocking.length
                ? s.toast("Active orders must be finished or cancelled first", "error")
                : setDeact(true)
            }
          >
            Deactivate my account
          </Button>
          {blocking.length > 0 && (
            <div className="mt-3">
              <LinkButton to={home + "/orders"} v="secondary">
                View my orders
              </LinkButton>
            </div>
          )}
        </Card>
      </section>
      {editing && <AddressForm initial={editing} onClose={() => setEditing(null)} onSaved={() => {
        if (buyer && new URLSearchParams(window.location.search).get("redirect") === "/buyer/checkout") go("/buyer/checkout", true);
      }} />}
      {rm && (
        <Confirm
          title="Remove this address?"
          text={`${rm.label} (${rm.fullAddress}) will be deleted.`}
          confirm="Remove"
          onConfirm={() => s.removeAddress(rm.id)}
          onClose={() => setRm(null)}
        />
      )}
      {deact && (
        <Confirm
          title="Deactivate your account?"
          text="Your account will be restricted. An administrator can restore it."
          confirm="Yes, deactivate"
          cancel="Cancel"
          onConfirm={s.deactivate}
          onClose={() => setDeact(false)}
        />
      )}
    </div>
  );
}

function NotificationList() {
  const s = useStore();
  const unread = s.notices.filter(n => !n.read).length;
  return (
      <section aria-labelledby="notices-heading">
        <h2 id="notices-heading" className="mb-3 text-lg font-semibold">Notifications{unread > 0 ? " (" + unread + ")" : ""}</h2>
        <div className="space-y-3">
          {unread > 0 && (
            <Button v="secondary" onClick={s.markAllNotices}>
              Mark all as read
            </Button>
          )}
          {!s.notices.length && <Card className="p-5 text-sm text-slate-600">No notifications yet.</Card>}
          <NotificationCards notices={s.notices} markRead={s.markNotice} formatTime={fmtDate} busy={s.busy} />
        </div>
      </section>
  );
}

export function Notifications() {
  return <div className="mx-auto max-w-3xl"><NotificationList /></div>;
}
