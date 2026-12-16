// Curated public contacts, no external request. City-only suggestions are not coverage guarantees.
const radioSource="https://crtc.gc.ca/eng/publications/reports/rp120309a.htm";
const radios={
 montreal:["Grand Montréal","95,1","https://assistance.radio-canada.ca/hc/fr/articles/6422872178964-Quelles-sont-les-fr%C3%A9quences-d-ICI-PREMI%C3%88RE"],
 laval:["Grand Montréal","95,1",radioSource],
 quebec:["Québec","106,3",radioSource],
 sherbrooke:["Estrie","101,1","https://crtc.gc.ca/eng/archive/2000/db2000-89.htm"],
 "trois rivieres":["Mauricie","96,5","https://crtc.gc.ca/eng/archive/2003/db2003-202.htm"],
 saguenay:["Saguenay–Lac-Saint-Jean","93,7",radioSource],
 chicoutimi:["Saguenay–Lac-Saint-Jean","93,7",radioSource],
 gatineau:["Outaouais","90,7","https://crtc.gc.ca/fra/archive/2001/pb2001-25.htm"],
 rimouski:["Bas-Saint-Laurent","89,1","https://crtc.gc.ca/eng/archive/1999/db99-426.htm"]
};
export const cityKey=v=>String(v||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/^(ville de |city of )/,"");
export function localRadio(city){
 const key=cityKey(city),r=Object.hasOwn(radios,key)?radios[key]:null;return r?{radio:{name:"ICI Première ("+r[0].replace("–","-")+")",frequency:r[1]+" FM",source:r[2],verification:"review_required"}}:{};
}
const police={
 montreal:{name:"Service de police de la Ville de Montréal (information générale)",phone:"514 280-2222",source:"https://spvm.qc.ca/a/Fiches/Details/911"},
 quebec:{name:"Service de police de la Ville de Québec",phone:"418 691-6911",source:"https://www.ville.quebec.qc.ca/nous_joindre/911/ligne-non-urgente.aspx"},
 gatineau:{name:"Service de police de la Ville de Gatineau",phone:"819 246-0222",source:"https://www.gatineau.ca/portail/default.aspx?p=pour_nous_joindre%2Ftrouvez_bon_service_selon_situation"},
 sherbrooke:{name:"Service de police de Sherbrooke",phone:"819 821-5555",source:"https://www.sherbrooke.ca/fr/services-a-la-population/immigrer-et-vivre-a-sherbrooke/la-sante-et-la-securite/securite"}
};
export function policeContact(city){const key=cityKey(city);return Object.hasOwn(police,key)?{...police[key],address:"",jurisdiction:"city_service"}:null;}
