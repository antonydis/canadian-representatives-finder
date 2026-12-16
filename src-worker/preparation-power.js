// Public outage contacts; municipality is a suggestion, not a service-territory guarantee.
// Sources checked 2026-12-16. No paid lookup and no additional personal data.
const hq={name:"Hydro-Québec",phone:"1 800 790-2424",source:"https://pannes.hydroquebec.com/pannes/en-cas-de-panne/"};
const municipal={
 "alma":{name:"Hydro-Alma",phone:"418 669-5155 (jour) / 418 669-5060 (hors heures)",source:"https://www.ville.alma.qc.ca/panne-et-urgence/"},
 "amos":{name:"Ville d’Amos",phone:"819 732-9111",source:"https://amos.quebec/services/travaux-publics-environnement-et-electricite/electricite"},
 "baie comeau":{name:"Électricité Baie-Comeau",phone:"418 296-4931 (jour) / 418 589-2166 (hors heures)",source:"https://www.ville.baie-comeau.qc.ca/services/services-essentiels/electricite-baie-comeau/"},
 "coaticook":{name:"Hydro-Coaticook",phone:"819 849-6331",source:"https://www.coaticook.ca/fr/joindre/"},
 "joliette":{name:"Hydro-Joliette",phone:"450 753-8100",source:"https://www.joliette.ca/services/hydro-joliette/signalez-une-panne-de-courant"},
 "jonquiere":{name:"Hydro-Jonquière",phone:"418 698-3370",source:"https://ville.saguenay.ca/services-aux-citoyens/securite-publique/numeros-durgence"},
 "magog":{name:"Hydro-Magog",phone:"819 843-3333 (jour) / 819 843-3334 (soir)",source:"https://www.ville.magog.qc.ca/batiment/hydro-magog-pannes-et-urgences/"},
 "sherbrooke":{name:"Hydro-Sherbrooke",phone:"819 821-5728",source:"https://www.sherbrooke.ca/fr/hydro-sherbrooke/pannes"},
 "westmount":{name:"Hydro Westmount",phone:"514 989-5201",source:"https://westmount.org/fr/services/hydro-westmount/pannes-de-courant"}
};
const cooperative={name:"Coopérative d’électricité de Saint-Jean-Baptiste",phone:"1 800 267-5583",source:"https://www.coopsjb.com/pannes/"};
// The cooperative operates in parts of these municipalities, not necessarily the entire city.
// https://www.coopsjb.com/wp-content/uploads/2025/05/Reglements-de-Regie-Interne-V2.pdf
const coopCities=new Set(["la presentation","marieville","mont saint gregoire","mont saint hilaire","rougemont","saint alexandre","saint alexandre d iberville","saint charles sur richelieu","saint damase","sainte angele de monnoir","sainte brigide d iberville","sainte cecile de milton","sainte marie madeleine","sainte sabine","saint jean baptiste","saint mathias sur richelieu","saint pie"]);
const cityKey=value=>String(value||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/^(ville de |city of )/,"").replace(/\bst\b/g,"saint").replace(/\bste\b/g,"sainte");
export function powerCandidates(city){
 const key=cityKey(city);if(!key)return [];
 if(key==="saguenay")return [hq,municipal.jonquiere];
 if(coopCities.has(key))return key==="saint jean baptiste"?[cooperative,hq]:[hq,cooperative];
 if(Object.hasOwn(municipal,key))return [municipal[key],hq];
 return [hq];
}
