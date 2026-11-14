export function MemberAvatar({ url, label }: { url: string | null | undefined; label: string | null | undefined }) {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-secondary bg-primary/10">
      {url ? (
        <img src={url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-serif text-sm font-bold text-primary">{(label ?? '?').charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
