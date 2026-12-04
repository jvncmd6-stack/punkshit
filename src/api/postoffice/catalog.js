export const STATIONERY=[
  ['classic','The Essential',0,'#f3ecde','#51473c','#99866a','#ded3be','#847362'],
  ['minimal','Atelier Blanc',0,'#f6f4ef','#343a40','#8e968f','#e4e3dc','#646d6b'],
  ['vintage','The Heritage',5,'#e7d7b9','#59412e','#92714a','#c9b28d','#795040'],
  ['botanical','Maison Botanique',5,'#e8ecdf','#3e5143','#72896e','#879c86','#405a49'],
  ['midnight','Nocturne',10,'#28374a','#ede5d2','#c5b17e','#273448','#b29a64'],
  ['rose','Belle Amour',10,'#f0dfdf','#694953','#a2747d','#c09ba0','#853d50'],
  ['royal','The Sovereign',15,'#eee5ce','#453e31','#ad9256','#202724','#ad9256']
].map(([id,name,price,paper,ink,accent,envelope,wax])=>({
  id,name,price,paper,ink,accent,envelope,wax
}));

export const stationery=id=>STATIONERY.find(s=>s.id===id);
