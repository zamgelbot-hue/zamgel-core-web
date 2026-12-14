import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { Language } from "../../data/commercial";
import type { GalleryImage } from "../../data/portfolio-gallery";

export function ProjectGallery({project,images,lang}:{project:string;images:GalleryImage[];lang:Language}) {
  const en=lang==="en";
  const [index,setIndex]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const item=images[index] ?? images[0];
  if(!item)return null;
  const label=item.label[en?1:0];
  const move=(delta:number)=>setIndex(i=>(i+delta+images.length)%images.length);
  const nav=(large=false)=><div className="flex items-center justify-between gap-3 border-t border-white/10 px-3 py-2 text-sm">
    <button type="button" onClick={()=>move(-1)} disabled={images.length<2} aria-label={en?"Previous screenshot":"Captura anterior"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 text-white hover:border-zam-orange disabled:opacity-30"><ChevronLeft aria-hidden="true"/></button>
    <div className="min-w-0 text-center" aria-live="polite"><span className="block text-xs font-semibold text-zam-orange">{index+1} / {images.length}</span><span className={"block text-zinc-200 "+(large?"text-sm":"text-xs")}>{label}</span></div>
    <button type="button" onClick={()=>move(1)} disabled={images.length<2} aria-label={en?"Next screenshot":"Siguiente captura"} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/15 text-white hover:border-zam-orange disabled:opacity-30"><ChevronRight aria-hidden="true"/></button>
  </div>;
  return <div className="border-b border-white/10 bg-[#090b10]">
    <button ref={trigger} type="button" onClick={()=>dialog.current?.showModal()} aria-label={(en?"Enlarge screenshot: ":"Ampliar captura: ")+project+" — "+label} className="group relative block w-full cursor-zoom-in">
      <div className="flex aspect-video items-center justify-center overflow-hidden"><img src={item.src} alt={project+" — "+label} loading="lazy" decoding="async" className="h-full w-full object-contain"/></div>
      <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-black/85 px-3 py-2 text-xs text-white"><Expand size={15} aria-hidden="true"/>{en?"Enlarge":"Ampliar"}</span>
    </button>
    {nav()}
    <dialog ref={dialog} aria-label={project+" — "+(en?"Screenshot gallery":"Galería de capturas")} onClose={()=>trigger.current?.focus()} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}} onKeyDown={e=>{if(e.key==="ArrowLeft"){e.preventDefault();move(-1)}if(e.key==="ArrowRight"){e.preventDefault();move(1)}}} className="fixed inset-0 m-auto max-h-[94dvh] w-[95vw] max-w-6xl overflow-auto rounded-2xl border border-white/20 bg-[#090b10] p-0 text-white backdrop:bg-black/85">
      <div className="flex items-center justify-between gap-4 px-4 py-3"><h3 className="font-heading text-lg font-bold">{project}</h3><button type="button" autoFocus onClick={()=>dialog.current?.close()} aria-label={en?"Close gallery":"Cerrar galería"} className="grid h-11 w-11 place-items-center rounded-xl border border-white/20"><X aria-hidden="true"/></button></div>
      <img src={item.src} alt={project+" — "+label} className="mx-auto max-h-[70dvh] w-full object-contain"/>
      {nav(true)}
    </dialog>
  </div>;
}
