import { useState, type ReactNode } from "react";
import { useStore, fmt, fmtDate, countdown } from "./store";
import {
  Button,
  Card,
  Chip,
  PageTitle,
  Icon,
  Img,
  Field,
  TextInput,
  Empty,
  Modal,
  Confirm,
  Alert,
  DataGate,
  Link,
  LinkButton,
  Tabs,
} from "./ui";
import { DataTable, type Col } from "./Table";
import { validImageUrl } from "./productImage";
import { uploadPhoto } from "./photoUpload";
import { available, productStatus, type Listing, type Purchase } from "./domain";

export function Status({ value }: { value: string }) {
  const green = [
    "AVAILABLE",
    "ACTIVE",
    "ACCEPTED",
    "PAID",
    "COMPLETED",
    "RESOLVED",
    "SUCCESS",
  ].includes(value);
  const red = [
    "SUSPENDED",
    "UNAVAILABLE",
    "SOLD",
    "CANCELLED",
    "REJECTED",
    "EXPIRED",
    "REFUNDED",
  ].includes(value);
  return (
    <Chip
      tone={
        value === "WITHDRAWN" ? "gray" : green
          ? "green"
          : red
            ? "red"
            : ["SHIPPED", "IN_TRANSIT", "DELIVERED", "IN_REVIEW"].includes(value)
              ? "blue"
              : "amber"
      }
    >
      {value === "AWAITING_PAYMENT"
        ? "PENDING"
        : value === "IN_REVIEW"
          ? "UNDER_REVIEW"
          : value.replaceAll("_", " ")}
    </Chip>
  );
}
function Search({
  value,
  set,
  placeholder,
}: {
  value: string;
  set: (s: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative mb-4 max-w-md">
      <Icon n="search" className="absolute left-3 top-3 size-5 text-slate-500" />
      <input
        className="sl-input pl-10"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  );
}
function Stat({ label, value, icon }: { label: string; value: ReactNode; icon: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-slate-500">
        <span className="text-sm font-medium">{label}</span>
        <Icon n={icon} />
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
    </Card>
  );
}
export function Overview() {
  const s = useStore();
  if(s.account?.role !== "ADMIN") return <SellerOverview />;
  const paid = s.orders.filter(o=>["PAID","COMPLETED"].includes(o.status));
  const volume = paid.reduce((n,o)=>n+o.total-(o.refund?.executedAt?o.refund.amount:0),0);
  const top = s.data.accounts.filter(a=>a.role==="SELLER").map(a=>({name:a.name,id:a.id,units:s.orders.filter(o=>o.sellerId===a.id && o.status==="COMPLETED").reduce((n,o)=>n+o.lines.reduce((t,l)=>t+l.qty,0),0)})).filter(a=>a.units>0).sort((a,b)=>b.units-a.units || a.name.localeCompare(b.name)).slice(0,3);
  const stats=[
    {label:"Active listings",icon:"tag",value:s.data.products.filter(p=>productStatus(p)==="AVAILABLE").length,to:"/admin/listings"},
    {label:"Pending offers",icon:"tag",value:s.offers.filter(o=>s.offerStatus(o)==="PENDING").length,to:"/admin/offers"},
    {label:"Ready to ship",icon:"truck",value:s.orders.filter(o=>o.status==="PAID" && o.tracking==="PENDING").length,to:"/admin/delivery"},
    {label:"Open cases",icon:"flag",value:s.cases.filter(c=>["OPEN","IN_REVIEW"].includes(c.status)).length,to:"/admin/cases"}
  ];
  return <><PageTitle title="Platform overview" sub="Monitor marketplace activity and pending tasks." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(stat=><Link key={stat.label} to={stat.to} className="rounded-xl hover:shadow-md"><Stat {...stat} /></Link>)}</div>
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className="p-5"><h2 className="mb-4 text-lg font-semibold">Recent transactions</h2><DataTable rows={[...s.orders].sort((a,b)=>b.createdAt-a.createdAt).slice(0,6)} cols={[
        {header:"Order",render:o=>o.id},{header:"Seller",render:o=>s.seller(o.sellerId).name},{header:"Status",render:o=><Status value={o.status} />},{header:"Total",render:o=>fmt(o.total)}
      ]} emptyTitle="No orders yet" /></Card>
      <Card className="p-5"><h2 className="text-2xl font-bold">Paid volume: {fmt(volume)}</h2>
        <LinkButton className="mt-5 w-full" to="/admin/listings">Manage listings</LinkButton>
        <h3 className="mt-6 font-semibold">Top sellers</h3><p className="mt-1 text-xs text-slate-500">By items sold in completed orders</p>
        {top.length?<ol className="mt-3 space-y-3">{top.map((a,i)=><li key={a.id} className="flex justify-between gap-3 text-sm"><span>{i+1}. {a.name}</span><span className="text-slate-500">{a.units} sold</span></li>)}</ol>:<p className="mt-3 text-sm text-slate-500">No completed sales yet.</p>}
      </Card>
    </div>
  </>;
}

function SellerOverview() {
  const s = useStore();
  const stats = [
    {label:"Active listings",icon:"tag",value:s.data.products.filter(p=>p.sellerId===s.actor && productStatus(p)==="AVAILABLE").length,to:"/seller/listings"},
    {label:"Pending offers",icon:"tag",value:s.offers.filter(o=>s.offerStatus(o)==="PENDING").length,to:"/seller/offers"},
    {label:"Ready to ship",icon:"truck",value:s.orders.filter(o=>o.status==="PAID" && o.tracking==="PENDING").length,to:"/seller/delivery"},
    {label:"Open cases",icon:"flag",value:s.cases.filter(c=>["OPEN","IN_REVIEW"].includes(c.status)).length,to:"/seller/cases"},
  ];
  const recent = [...s.orders].sort((a,b)=>b.createdAt-a.createdAt).slice(0,4);
  const sales = s.orders.filter(o=>["PAID","COMPLETED"].includes(o.status)).reduce((n,o)=>n+o.total-(o.refund?.executedAt?o.refund.amount:0),0);
  return <>
    <PageTitle title="Seller overview" sub="Your listings, incoming orders and next actions in one place." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(stat=><Link key={stat.label} to={stat.to} className="rounded-xl focus-visible:outline-emerald-700 hover:shadow-md"><Stat {...stat} /></Link>)}</div>
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Link to="/seller/orders" className="block min-w-0 rounded-xl focus-visible:outline-emerald-700 hover:shadow-md"><Card className="p-5">
        <h2 className="mb-4 text-lg font-semibold">Recent orders</h2>
        <DataTable rows={recent} pagination={false} cols={[
          {header:"Order",render:o=>o.id},{header:"Status",render:o=><Status value={o.status} />},{header:"Total",render:o=>fmt(o.total)}
        ]} emptyTitle="No orders yet" emptyHint="Your latest orders will appear here." />
      </Card></Link>
      <Card className="p-5"><h2 className="text-2xl font-bold">Total sales: {fmt(sales)}</h2>
        <LinkButton className="mt-6 w-full" to="/seller/listings?new=1"><Icon n="plus" />List a new item</LinkButton>
      </Card>
    </div>
  </>;
}

export function Listings() {
  const s = useStore();
  const admin = s.account?.role === "ADMIN";
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [edit, setEdit] = useState<Listing | null | undefined>(() => !admin && new URLSearchParams(window.location.search).get("new") === "1" ? null : undefined);
  const [target, setTarget] = useState<Listing>();
  const rows = s.data.products.filter(
    (p) =>
      (admin || p.sellerId === s.actor) &&
      (!q || p.title.toLowerCase().includes(q.toLowerCase())) &&
      (filter === "ALL" || productStatus(p) === filter),
  );
  return (
    <>
      <PageTitle
        title={admin ? "Listing moderation" : "Product listing"}
        sub={
          admin
            ? "Review marketplace listings and manage their availability."
            : "Manage your items, prices, and availability."
        }
        action={
          !admin && (
            <Button onClick={() => setEdit(null)}>
              <Icon n="plus" />
              New listing
            </Button>
          )
        }
      />
      <div className="flex flex-wrap items-start gap-3">
        <Search value={q} set={setQ} placeholder="Search listings" />
        <select
          aria-label="Listing status"
          className="sl-input w-auto"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["ALL", "AVAILABLE", "RESERVED", "SOLD", "UNAVAILABLE"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <Card>
        <DataTable
          rows={rows}
          resetKey={q + filter}
          cols={[
            {
              header: "Listing",
              render: (p) => (
                <div>
                  <Img p={p} className="mb-2 h-16 w-20 rounded-lg" label={false} />
                  <p className="font-semibold">{p.title}</p>
                  {admin && <p className="mt-1 text-xs text-slate-500">{s.seller(p.sellerId).name}</p>}
                </div>
              ),
            },
            { header: "Price", render: (p) => fmt(p.price) },
            {
              header: "Stock",
              render: (p) => (
                <div>
                  {productStatus(p) === "SOLD" ? "-" : <>{available(p)} available{p.reserved > 0 && <p className="text-xs text-slate-500">{p.reserved} reserved</p>}</>}
                </div>
              ),
            },
            { header: "Status", render: (p) => <Status value={productStatus(p)} /> },
            {
              header: "Actions",
              render: (p) =>
                admin ? (productStatus(p) === "SOLD" ? <span>-</span> :
                  <Button v={p.enabled ? "dangerOutline" : "successOutline"} onClick={() => setTarget(p)}>
                    {p.enabled ? "Disable" : "Restore"}
                  </Button>
                ) : (
                  <Button v="secondary" onClick={() => setEdit(p)}>
                    <Icon n={productStatus(p) === "SOLD" ? "eye" : "edit"} />
                    {productStatus(p) === "SOLD" ? "View" : "Edit"}
                  </Button>
                ),
            },
          ]}
          emptyTitle="No listings found"
          emptyHint="Change your search or create a listing."
        />
      </Card>
      {edit !== undefined && <ListingForm listing={edit} onClose={() => setEdit(undefined)} />}
      {target && (
        <Confirm
          title={target.enabled ? "Disable listing?" : "Restore listing?"}
          text={`${target.title}. Buyer availability will update immediately; historical orders remain intact.`}
          confirm={target.enabled ? "Disable listing" : "Restore listing"}
          danger={target.enabled}
          onClose={() => setTarget(undefined)}
          onConfirm={() => s.moderate(target.id, !target.enabled)}
        />
      )}
    </>
  );
}
function ListingForm({ listing, onClose }: { listing: Listing | null; onClose: () => void }) {
  const s = useStore();
  const [f, set] = useState({
    modelId: listing?.modelId ?? s.data.models[0]?.id ?? "",
    price: String(listing?.price ?? ""),
    stock: String(listing?.stock ?? 1),
    minOfferPct: String(listing?.minOfferPct ?? 75),
    condition: listing?.condition ?? "Good",
    desc: listing?.desc ?? "",
    imageUrl: listing?.imageUrl ?? "",
    uploadToken: "",
    enabled: listing?.enabled ?? true,
  });
  const readOnly = !!listing && productStatus(listing) === "SOLD";
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const imageValid = !!f.imageUrl.trim() && validImageUrl(f.imageUrl);
  const upload = async (file?: File) => {
    if (!file || uploading || saving || readOnly) return;
    setUploading(true); setPhotoError("");
    try {
      const result = await uploadPhoto(file);
      set(current => ({ ...current, ...result }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Photo upload failed. Please retry.");
    } finally { setUploading(false); }
  };
  const save = async () => {
    if (readOnly || !imageValid || uploading || saving || !!photoError) return;
    setSaving(true);
    try {
      if (
        await s.saveListing({
          ...f,
          id: listing?.id,
          price: Number(f.price),
          stock: Number(f.stock),
          minOfferPct: Number(f.minOfferPct),
        })
      )
        onClose();
    } finally { setSaving(false); }
  };
  return (
    <Modal
      title={readOnly ? "Listing details" : listing ? "Edit listing" : "Create listing"}
      onClose={onClose}
      actions={
        <>
          <Button v="secondary" onClick={onClose}>
            Cancel
          </Button>
          {!readOnly && <Button onClick={save} disabled={!imageValid || uploading || saving || !!photoError}>{saving ? "Saving…" : listing ? "Save listing" : "Publish listing"}</Button>}
        </>
      }
    >
      <fieldset disabled={readOnly || saving} className="space-y-4">
        {!readOnly && <label className={`relative inline-flex min-h-11 items-center gap-2 rounded-lg border border-emerald-700 focus-within:ring-2 focus-within:ring-emerald-700 focus-within:ring-offset-2 px-4 py-2 font-semibold text-emerald-800 ${uploading ? "opacity-60" : "cursor-pointer"}`}>
          {uploading ? "Uploading…" : imageValid ? "Change photo" : "+ Upload photo"}
          <input aria-label={imageValid ? "Change photo" : "Upload photo"} type="file" accept="image/jpeg,image/png,image/webp"
            disabled={uploading || saving} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void upload(file); }} />
        </label>}
        {!readOnly && <p className="text-xs text-slate-500">A photo is required to publish or save. JPG, PNG or WebP, up to 2 MB.</p>}
        {photoError && <p role="alert" className="text-sm text-red-700">{photoError}</p>}
        {imageValid && <Img p={{ title: listing?.title ?? s.data.models.find(m => m.id === f.modelId)?.name ?? "Product", category: "", hue: 160, imageUrl: f.imageUrl }} className="h-40 w-full rounded-lg" />}
        <Field label="Catalogue model">
          {(p) => (
            <select
              {...p}
              value={f.modelId}
              onChange={(e) => set({ ...f, modelId: e.target.value })}
            >
              {s.data.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        {(["price", "stock", "minOfferPct"] as const).map((k) => (
          <TextInput
            key={k}
            label={
              {
                price: "Price (RM)",
                stock: "On-hand quantity",
                minOfferPct: "Minimum offer (% of price)",
              }[k]
            }
            type="number"
            step={k === "price" ? ".01" : "1"}
            value={f[k]}
            onChange={(e) => set({ ...f, [k]: e.target.value })}
          />
        ))}
        <Field label="Condition">
          {(p) => (
            <select
              {...p}
              value={f.condition}
              onChange={(e) => set({ ...f, condition: e.target.value as "Good" })}
            >
              {["Like new", "Good", "Fair"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Appearance and description">
          {(p) => (
            <textarea maxLength={120}
              {...p}
              className={p.className + " py-2"}
              value={f.desc}
              onChange={(e) => set({ ...f, desc: e.target.value })}
            />
          )}
        </Field>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={f.enabled}
            disabled={!!listing && !listing.enabled}
            onChange={(e) => set({ ...f, enabled: e.target.checked })}
          />
          Listing enabled
        </label>
        {listing && !listing.enabled && (
          <p className="text-xs">Ask Admin to restore a disabled listing.</p>
        )}
      </fieldset>
    </Modal>
  );
}

export function IncomingOffers() {
  const s = useStore();
  const admin = s.account?.role === "ADMIN";
  const [q, setQ] = useState("");
  const rows = s.offers.filter((o) =>
    s.product(o.productId)?.title.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Incoming offers"
        sub="Accepting an offer doesn't hold the item—it stays available until the buyer checks out."
      />
      {!s.offers.length && !q.trim() ? <Empty title="No offers yet" text="Offers submitted by buyers will appear here." /> : <>
      <Search value={q} set={setQ} placeholder="Search offered products" />
      <Card>
        <DataTable
          rows={rows}
          resetKey={q}
          cols={[
            {
              header: "Product / buyer",
              render: (o) => (
                <div className="font-medium">
                  {s.product(o.productId).title}
                  <p className="text-xs text-slate-500">
                    {s.data.accounts.find((a) => a.id === o.buyerId)?.name}
                  </p>
                </div>
              ),
            },
            { header: "Offer", render: (o) => fmt(o.proposed) },
            { header: "Status", render: (o) => <Status value={s.offerStatus(o)} /> },
            { header: "Remaining", render: (o) => countdown(o.expiresAt - s.now) },
            ...(!admin ? [{
              header: "Decision",
              render: (o: (typeof rows)[number]) => (
                <div className="flex gap-2">
                  <Button
                    disabled={s.offerStatus(o) !== "PENDING"}
                    onClick={() => s.demoRespondOffer(o.id, true)}
                  >
                    Accept
                  </Button>
                  <Button
                    v="secondary"
                    disabled={s.offerStatus(o) !== "PENDING"}
                    onClick={() => s.demoRespondOffer(o.id, false)}
                  >
                    Decline
                  </Button>
                </div>
              ),
            }] : []),
          ]}
          emptyTitle="No offers found"
          emptyHint="Offers submitted by buyers will appear here."
        />
      </Card></>}
    </>
  );
}

export function ManagedOrders({ deliveryOnly = false }: { deliveryOnly?: boolean }) {
  const s = useStore();
  const admin = s.account?.role === "ADMIN";
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [chosen, setChosen] = useState<string>();
  const [shipping, setShipping] = useState<string>();
  const matches = (o: Purchase) => filter === "ALL" ||
    (filter === "PAID" && o.status === "PAID") || (filter === "COMPLETED" && o.status === "COMPLETED") || (filter === "CANCELLED" && o.status === "CANCELLED") ||
    (filter === "READY" && o.status === "PAID" && o.tracking === "PENDING") ||
    (filter === "UNPAID" && o.status === "AWAITING_PAYMENT") ||
    (filter === "SHIPPED" && ["SHIPPED", "IN_TRANSIT"].includes(o.tracking)) ||
    (filter === "DELIVERED" && o.tracking === "DELIVERED") ||
    (filter === "FINISHED" && ["COMPLETED", "CANCELLED", "EXPIRED"].includes(s.orderStatus(o)));
  const rows = s.orders.filter(o => (!deliveryOnly || ["PAID", "COMPLETED"].includes(o.status)) && matches(o) &&
    (o.id + " " + o.lines.map(l=>l.title).join(" ")).toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.createdAt-a.createdAt);
  const order = s.data.orders.find(o=>o.id===chosen);
  const shipment = s.data.orders.find(o=>o.id===shipping);
  const cols: Col<Purchase>[] = [
    {header:"Order ID",render:o=><div className="max-w-64 break-all font-medium">{o.id}<p className="mt-1 text-xs text-slate-500">{o.lines.map(l=>l.title).join(", ")}</p></div>},
    {header:"Buyer",render:o=>s.data.accounts.find(a=>a.id===o.buyerId)?.name},
    ...(admin ? [{header:"Seller",render:(o:Purchase)=>s.seller(o.sellerId).name}] : []),
  ];
  if(deliveryOnly) cols.push(
    {header:"Delivery",render:o=>o.tracking==="PENDING"?<Chip tone="amber">Ready to ship</Chip>:<Status value={o.tracking} />},
    {header:"Courier",render:o=>o.courier || <span className="text-slate-400">Not shipped yet</span>},
    {header:"Tracking ID",render:o=>o.trackingNumber || <span className="text-slate-400">Not shipped yet</span>},
    {header:"Actions",render:o=>!admin && o.status==="PAID" && o.tracking==="PENDING"?<Button onClick={()=>setShipping(o.id)}>Ship order</Button>:<Button v="secondary" onClick={()=>setChosen(o.id)}>View order</Button>},
  );
  else cols.push(
    {header:"Total",render:o=>fmt(o.total)},
    {header:"Order",render:o=><div className="flex flex-col items-start gap-2"><Status value={o.status} />{o.refund && <Status value={o.refund.executedAt?"REFUNDED":"REFUND AUTHORISED"} />}</div>},

  );
  const tabs = admin && !deliveryOnly ? [{id:"ALL",label:"All"},{id:"PAID",label:"Paid"},{id:"COMPLETED",label:"Completed"},{id:"CANCELLED",label:"Cancelled"}] : deliveryOnly ? [{id:"ALL",label:"All"},{id:"READY",label:"Ready to ship"},{id:"SHIPPED",label:"Shipped"},{id:"DELIVERED",label:"Delivered"}] :
    [{id:"ALL",label:"All"},{id:"UNPAID",label:"To pay"},{id:"READY",label:"Ready to ship"},{id:"SHIPPED",label:"Shipped"},{id:"DELIVERED",label:"Delivered"},{id:"FINISHED",label:"Finished"}];
  return <>
    <PageTitle title={deliveryOnly?"Delivery":admin?"Orders & payments":"Orders"} sub={admin?"Monitor all marketplace orders, payments, and transaction statuses.":deliveryOnly?"Ship paid orders and follow their delivery progress.":"Track buyer payments, ship orders, and follow delivery status."} />
    <Tabs tabs={tabs} value={filter} onChange={setFilter} />
    <Search value={q} set={setQ} placeholder="Search orders or products" />
    <Card><DataTable rows={rows} resetKey={q+filter+deliveryOnly} cols={cols} onOpen={!deliveryOnly?o=>setChosen(o.id):undefined} openLabel={"\u2192"} emptyTitle="No matching orders" emptyHint="Orders matching your filters will appear here." /></Card>
    {order && <OrderPanel order={order} onClose={()=>setChosen(undefined)} admin={admin} />}
    {shipment && <ShipPanel order={shipment} onClose={()=>setShipping(undefined)} />}
  </>;
}
function ShipPanel({order, onClose}: {order: Purchase; onClose:()=>void}) {
  const s = useStore();
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const [pending, setPending] = useState(false);
  const ready = order.status === "PAID" && order.tracking === "PENDING";
  return <Modal title="Ship order" onClose={onClose} actions={<><Button v="secondary" disabled={pending} onClick={onClose}>Cancel</Button><Button disabled={pending || !ready || !courier.trim() || !tracking.trim()} onClick={async()=>{setPending(true);try {if(await s.ship(order.id,courier.trim(),tracking.trim())) onClose();} finally {setPending(false);}}}>{pending?"Saving...":"Ship order"}</Button></>}>
    <p className="mb-4 text-slate-500">{order.id} · {order.lines.map(l=>l.title).join(", ")}</p>
    <div className="space-y-3"><TextInput label="Courier" maxLength={100} value={courier} onChange={e=>setCourier(e.target.value)} /><TextInput label="Tracking ID" maxLength={100} value={tracking} onChange={e=>setTracking(e.target.value)} /></div>
  </Modal>;
}
function OrderPanel({
  order: o,
  onClose,
  admin,
}: {
  order: Purchase;
  onClose: () => void;
  admin: boolean;
}) {
  const s = useStore();
  const [courier, setCourier] = useState(o.courier ?? "Demo Courier");
  const [tracking, setTracking] = useState(o.trackingNumber ?? "");
  return (
    <Modal
      title="Order details"
      onClose={onClose}
      actions={
        <Button v="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="break-all text-xs text-slate-500">{o.id}</p>
        <div className="space-y-2"><p>Order status : <Status value={o.status} /></p><p>Delivery status : <Status value={o.status === "CANCELLED" ? "CANCELLED" : o.tracking} /></p></div>
        <p>{o.address}</p>
        <ul className="divide-y divide-slate-100">
          {o.lines.map((l) => (
            <li className="py-2" key={l.productId}>
              {l.title}
              <p>
                {l.qty} × {fmt(l.unitPrice)}
              </p>
            </li>
          ))}
        </ul>
        <p className="font-semibold">Total {fmt(o.total)}</p>
        <p className="text-xs text-slate-500">
          Created on : {fmtDate(o.createdAt)}<br />Payment deadline : {fmtDate(o.payDeadline)}
        </p>
        {!admin && o.status === "PAID" && o.tracking === "PENDING" && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <TextInput
              label="Courier"
              value={courier}
              onChange={(e) => setCourier(e.target.value)}
            />
            <TextInput
              label="Tracking number"
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
            />
            <Button onClick={() => s.ship(o.id, courier, tracking)}>Mark as shipped</Button>
          </div>
        )}
        {o.trackingNumber && (
          <p>
            Courier: {o.courier}
            <br />
            Tracking ID: {o.trackingNumber}
          </p>
        )}
        {o.tracking === "SHIPPED" && (
          <Alert title="Waiting for automatic transit">
            {countdown((o.nextAdvanceAt ?? 0) - s.now)} remaining. Buyer confirms delivery and
            receipt separately.
          </Alert>
        )}
        <ol className="space-y-2 border-l-2 border-emerald-200 pl-4">
          {s.data.events
            .filter((e) => e.orderId === o.id)
            .map((e) => (
              <li key={e.id}>
                <strong>{e.type.replaceAll("_", " ")}</strong>
                <p className="text-xs text-slate-500">
                  {fmtDate(e.at)}
                </p>
              </li>
            ))}
        </ol>
        {o.refund && (
          <Alert title={o.refund.executedAt ? "Refund processed" : "Refund authorised"}>
            {fmt(o.refund.amount)} · {o.refund.reason}
            {admin && !o.refund.executedAt && (
              <Button className="mt-2" onClick={() => s.executeRefund(o.id)}>
                Simulate refund processing
              </Button>
            )}
          </Alert>
        )}
      </div>
    </Modal>
  );
}

export function Users() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [target, setTarget] = useState<string>();
  const user = s.data.accounts.find((a) => a.id === target);
  return (
    <>
      <PageTitle title="User management" sub="Account restrictions apply across all workplaces." />
      <Tabs tabs={[{id:"ALL",label:"All"},{id:"BUYER",label:"Buyers"},{id:"SELLER",label:"Sellers"},{id:"SUSPENDED",label:"Suspended"}]} value={filter} onChange={setFilter} />
      <Search value={q} set={setQ} placeholder="Search names or emails" />
      <Card>
        <DataTable
          rows={s.data.accounts.filter((a) =>
            (filter === "ALL" || a.role === filter || (filter === "SUSPENDED" && a.status === "SUSPENDED")) && (a.name + " " + a.email).toLowerCase().includes(q.toLowerCase()),
          )}
          resetKey={q+filter}
          cols={[
            {
              header: "Account",
              render: (a) => (
                <div className="font-medium">
                  {a.name}
                  <p className="text-xs text-slate-500">{a.email}</p>
                </div>
              ),
            },
            { header: "Role", render: (a) => <Status value={a.role} /> },
            { header: "Status", render: (a) => <Status value={a.status} /> },
            {
              header: "Action",
              render: (a) => (
                <Button v="secondary" disabled={a.role === "ADMIN"} onClick={() => setTarget(a.id)}>
                  {a.role === "ADMIN" ? "Admin user" : a.status === "ACTIVE" ? "Suspend" : "Restore"}
                </Button>
              ),
            },
          ]}
          emptyTitle="No users found"
          emptyHint="Try another search."
        />
      </Card>
      {user && (
        <Confirm
          title={user.status === "ACTIVE" ? "Suspend account?" : "Restore account?"}
          cancel="Cancel"
          text={<><p className="font-semibold">{user.name} <Chip>{user.role === "SELLER" ? "Seller" : "Buyer"}</Chip></p><p className="mt-1 text-slate-500">{user.email}</p><p className="mt-3">{user.status === "ACTIVE" ? (user.role === "SELLER" ? "This seller will not be able to sign in. Their listings will be disabled and must be restored manually after the account is restored." : "This buyer will not be able to sign in or place new orders.") : (user.role === "SELLER" ? "This seller can sign in again. Restore their listings separately to make them available." : "This buyer can sign in and place orders again.")}</p></>}
          confirm={user.status === "ACTIVE" ? "Suspend" : "Restore"}
          danger={user.status === "ACTIVE"}
          onClose={() => setTarget(undefined)}
          onConfirm={() =>
            s.setAccountStatus(user.id, user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")
          }
        />
      )}
    </>
  );
}
export function Categories() {
  const s = useStore();
  const [name, setName] = useState("");
  const [edit, setEdit] = useState<string>();
  const [open, setOpen] = useState(false);
  const items = (name:string) => s.data.products.filter(p=>p.category===name).length;
  const linked = (name:string) => s.data.models.some(m=>m.category===name);
  const save = async () => {if(name.trim() && await s.saveCategory(name.trim(),edit)) {setOpen(false);setName("");setEdit(undefined);}};
  return <><PageTitle title="Categories" sub="Manage marketplace categories for buyers and sellers." />
    <Button className="mb-5 w-full" onClick={()=>{setEdit(undefined);setName("");setOpen(true);}}><Icon n="plus" />Add new category</Button>
    <Card><DataTable rows={s.data.categories.map(name=>({id:name,name}))} cols={[
      {header:"Name",render:c=>c.name},{header:"Items",render:c=>items(c.name)},
      {header:"Actions",render:c=><div className="flex gap-2"><Button v="secondary" onClick={()=>{setEdit(c.name);setName(c.name);setOpen(true);}}>Rename</Button>
        <Button v="dangerOutline" disabled={items(c.name)>0 || linked(c.name)} title={items(c.name)>0?"This category contains items.":linked(c.name)?"This category is used by catalogue models.":undefined} onClick={()=>s.deleteCategory(c.name)}>Remove</Button></div>}
    ]} emptyTitle="No categories" emptyHint="Add your first category above." /></Card>
    {open && <Modal title={edit?"Rename category":"Add new category"} onClose={()=>setOpen(false)} actions={<><Button v="secondary" onClick={()=>setOpen(false)}>Cancel</Button><Button disabled={!name.trim() || s.busy} onClick={save}>Save category</Button></>}>
      <TextInput label="Category name" autoFocus maxLength={100} placeholder="Enter a new name for category..." value={name} onChange={e=>setName(e.target.value)} />
    </Modal>}
  </>;
}
export function ManagedCases() {
  const s = useStore();
  const admin = s.account?.role === "ADMIN";
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [chosen, setChosen] = useState<string>();
  const [note, setNote] = useState("");
  const [refund, setRefund] = useState("0");
  const c = s.cases.find((c) => c.id === chosen);
  return (
    <>
      <PageTitle
        title="Reports & disputes"
        sub={
          admin
            ? "Investigate cases, record decisions and authorise eligible refunds."
            : "Follow cases involving your transactions and administrator decisions."
        }
      />
      {admin && <Tabs tabs={[{id:"ALL",label:"All"},{id:"OPEN",label:"Open"},{id:"RESOLVED",label:"Resolved"},{id:"WITHDRAWN",label:"Withdrawn"}]} value={filter} onChange={setFilter} />}
      <Search value={q} set={setQ} placeholder="Search cases" />
      <Card>
        <DataTable
          rows={s.cases.filter((c) =>
            (filter === "ALL" || c.status === filter) && (c.id + " " + c.details).toLowerCase().includes(q.toLowerCase()),
          ).sort((a,b)=>Number(b.status === "OPEN")-Number(a.status === "OPEN") || b.createdAt-a.createdAt)}
          resetKey={q+filter}
          cols={[
            {
              header: "Case",
              render: (c) => (
                <div>
                  <span className="font-medium">{c.type.toLowerCase().replaceAll("_", " ").replace(/^./, ch=>ch.toUpperCase())}</span>
                  <p className="max-w-xs truncate text-xs text-slate-500">{c.details}</p>
                  {c.caseType === "USER_REPORT" && <p className="mt-1 text-xs text-slate-400">User: {s.data.accounts.find(a=>a.id===c.subjectId)?.name || c.subjectId || "Unavailable"}</p>}
                  {c.caseType === "PRODUCT_REPORT" && <p className="mt-1 text-xs text-slate-400">Listing: {s.product(c.productId)?.title || c.productId}</p>}
                  {c.orderId && <p className="mt-1 text-xs text-slate-400">{c.orderId} · {s.orders.find(o=>o.id===c.orderId)?.lines.map(l=>l.title).join(", ") || s.product(c.productId)?.title}</p>}
                </div>
              ),
            },
            {
              header: "Reporter",
              render: (c) => s.data.accounts.find((a) => a.id === c.reporterId)?.name,
            },
            { header: "Status", render: (c) => <Status value={c.status} /> },
            {
              header: "Action",
              render: (c) => (
                <Button
                  v={["OPEN", "IN_REVIEW"].includes(c.status) ? "secondary" : "muted"}
                  onClick={() => {
                    setChosen(c.id);
                    setNote(c.resolution ?? "");
                    setRefund("0");
                  }}
                >
                  {["OPEN", "IN_REVIEW"].includes(c.status) ? "Open case" : "View details"}
                </Button>
              ),
            },
          ]}
          emptyTitle="No cases found"
          emptyHint="Buyer reports will appear in the shared case queue."
        />
      </Card>
      {c && (
        <Modal
          title="Case review"
          onClose={() => setChosen(undefined)}
          actions={
            <Button v="secondary" onClick={() => setChosen(undefined)}>
              Close
            </Button>
          }
        >
          <div className="space-y-4">
            <Status value={c.status} />
            <p>{c.details}</p>
            <p className="break-all text-xs text-slate-500">Order: {c.orderId}</p>
            {c.resolution && <Alert title="Admin decision">{c.resolution}</Alert>}
            {admin && ["OPEN", "IN_REVIEW"].includes(c.status) && (
              <>
                <Field label="Resolution note">
                  {(p) => (
                    <textarea maxLength={120}
                      {...p}
                      className={p.className + " py-2"}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  )}
                </Field>
                <TextInput
                  label="Authorised refund (RM; 0 for none)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={refund}
                  onChange={(e) => setRefund(e.target.value)}
                />
                <Button
                  disabled={Array.from(JSON.stringify({note:note.trim(),refund_amount:Number(refund || 0).toFixed(2)})).length > 120}
                  onClick={async () => {
                    if (await s.resolve(c.id, note, Number(refund))) setChosen(undefined);
                  }}
                >
                  Resolve case
                </Button>
                {Array.from(JSON.stringify({note:note.trim(),refund_amount:Number(refund || 0).toFixed(2)})).length > 120 && <p className="text-sm text-red-700">Shorten the decision note before saving.</p>}
                <p className="text-xs text-slate-500">
                  Refund authorisation and simulated payment processing are separate steps. Process
                  an approved refund in Orders & payments.
                </p>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
export function Settings() {
  const s = useStore();
  const [f, set] = useState(s.data.settings);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const keys = ["paymentMinutes", "offerHours", "cooldownSeconds"] as const;
  const max = {paymentMinutes:1440,offerHours:168,cooldownSeconds:86400};
  const valid = keys.every(k=>Number.isInteger(f[k]) && f[k]>=1 && f[k]<=max[k]);
  const changed = keys.some(k=>f[k]!==s.data.settings[k]);
  const hints = {paymentMinutes:"Unpaid orders are automatically cancelled after this window.",offerHours:"Pending buyer offers expire if not accepted within this time.",cooldownSeconds:"Wait time before a shipped order automatically advances to In transit."};
  return <><PageTitle title="Platform settings" sub="Changes apply to new orders and offers only. Existing deadlines remain unchanged." />
    <Card className="max-w-2xl p-6"><form className="space-y-5" onSubmit={async e=>{e.preventDefault();if(!valid || !changed || pending)return;setPending(true);setSaved(false);try {if(await s.saveSettings(f))setSaved(true);} finally {setPending(false);}}}>
      {keys.map(k=><TextInput key={k} label={{paymentMinutes:"Payment timeout (minutes)",offerHours:"Offer validity (hours)",cooldownSeconds:"Shipping cooldown (seconds)"}[k]} hint={hints[k]} type="number" min={1} max={max[k]} step={1} required value={Number.isNaN(f[k])?"":f[k]} error={!Number.isInteger(f[k]) || f[k]<1 || f[k]>max[k] ? "Enter a whole number from 1 to " + max[k] + "." : undefined} onChange={e=>{setSaved(false);set({...f,[k]:e.target.value===""?NaN:Number(e.target.value)});}} />)}
      <Alert title="Delivery status rules">Only Shipped {"\u2192"} In transit updates automatically. Buyers confirm delivery and receipt manually.</Alert>
      <div className="flex items-center gap-3"><Button type="submit" disabled={!changed || !valid || pending || s.busy}>Save settings</Button>{saved && !changed && <span role="status" className="text-sm text-emerald-700">Saved</span>}</div>
    </form></Card>
  </>;
}
export function Notices() {
  const s = useStore();
  return (
    <>
      <PageTitle
        title="Notifications"
        sub="Updates for the currently selected account."
        action={
          <Button v="secondary" onClick={s.markAllNotices}>
            Mark all as read
          </Button>
        }
      />
      {!s.notices.length ? (
        <Empty title="You're all caught up" text="New marketplace events will appear here." />
      ) : (
        <div className="space-y-3">
          {s.notices.map((n) => (
            <Card key={n.id} className="flex items-start gap-4 p-5">
              <span className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                <Icon n="bell" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{n.title}</h2>
                <p className="mt-1 break-words text-sm text-slate-600">{n.body}</p>
                <p className="mt-2 text-xs text-slate-500">{fmtDate(n.at)}</p>
              </div>
              {!n.read && (
                <Button v="ghost" onClick={() => s.markNotice(n.id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
export function Workplace({ page }: { page: string }) {
  const pages: Record<string, ReactNode> = {
    overview: <Overview />,
    listings: <Listings />,
    listing: <Listings />,
    offers: <IncomingOffers />,
    orders: <ManagedOrders key="orders" />,
    delivery: <ManagedOrders key="delivery" deliveryOnly />,
    users: <Users />,
    categories: <Categories />,
    cases: <ManagedCases />,
    settings: <Settings />,
    notifications: <Notices />,
    notification: <Notices />,
  };
  return (
    <DataGate>
      {pages[page] ?? (
        <Empty title="Page not found" text="Choose a page from the workplace navigation." />
      )}
    </DataGate>
  );
}
