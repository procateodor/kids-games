/** The Romanian rounds, level by level (engine/rounds.ts says how they are written; dev/lay.mts lays the crossings). */
export const ROUNDS = `
u1-1
+ pui pui11
+ urs urs11
u1-2
+ pod pod13 dop11d
u1-3
+ cals sac11 cal31d
u1-4
+ cube cub13 bec11d
+ lupi pui13 lup11d
u1-5
+ nasc nas12 sac21d
+ macl cal12 mac21d
u1-6
o words 4 14 16
u1-7
+ leup leu12 lup31d
+ ceas sac11d ceas13
u1-8
+ lupoda dop11d dulap11 lup31d pod33
u2-1
+ racs arc31d rac21 sac13
u2-2
+ cuib cub14 cuib31d cui22
+ patns nas12 pat21d
u2-3
+ casăm casă14 masă41d sac12d
u2-4
o low 6 15 8
u2-5
+ vulpe vulpe12 leu51d lup21d
+ racte carte11 rac31d arc13
u2-6
+ capră capră13 pară41d rac22d
+ casăn nas31d casă13 cană11
u2-7
+ steac stea11 sac11d ceas13
+ corttp cort14 porc11d tort41d
u2-8
+ castel castel14 sac12d stea12 ceas31d
u3-1
_ aeou cAl lUp nOr
_ aiuă pUi pAt mĂr
+ macs mac13 sac31d
+ lupic pui13 cui31d lup11d
u3-2
_ pbmn Pat Barcă Nucă
_ aeiu vAcă pEște lUnă
+ barcă barcă13 rac41d
+ tobăec bec31d tobă11
u3-3
_ crsl Cort Rață Sac Leu
+ caprăs scară13 arc21d capră11
+ macsă masă11 mac11d casă13
u3-4
_ aăâe mÂnă mĂr pAt
_ șțst coȘ raȚă Tobă
+ canăus cană11 nucă31d casă11d
+ leupca leu31d lup23 cal11
u3-5
o low 7 18 10
+ podrc pod11d porc11 dop13
u3-6
_ gcmb Găină Cană Masă
_ nlrd stiLou uRs baNană
+ casăbr scară14 barcă21d casă12
u3-7
_ vlrs Vulpe soaRe baLon caSă
+ porcaă pară13 porc31d capră11
+ urscba sac52d urs32 cub31d rac11
u3-8
_ aeou pOrc cApră tOrt lUnă
+ caprăes pară14 ceapă11d capră31d casă31
u4-1
* castel s 4
* carpet p 4
+ steacl cal11 ceas11d stea14
u4-2
_ cțid Cheie Dulap arIci
* nasture n 4
+ turnoc nor23 turn41d cort11
u4-3
+ carteo carte14 rac12d cort41d
* cartos o 4
u4-4
o gold 3 16 8
+ parățc pară41d rac32 rață14
u4-5
* castel c 4
* soarele r 5
u4-6
+ munter tren31d turn12 munte14
* sacrie s 5
u4-7
* marecu m 4
_ gjrb minGe soaRe Bec
+ cortal rac13 cal33d cort11d arc34
u4-8
+ cartepă carte12 capră21d ceapă51d arc14
+ mingeor minge11 nor31d
u5-1
~ ba,na,nă,lon ba-na-nă10 ba-lon11
~ ro,bot,mor,cov ro-bot10 mor-cov11
~ ca,să,ma,ra,ță ca-să10 ma-să11 ra-ță12
+ vacănu vacă13 nucă31d cană11
u5-2
~ pi,si,că,fur,ni pi-si-că10 fur-ni-că11
~ cas,tel,ba,lon,le,nă cas-tel10 ba-lon11 ba-le-nă12
~ lu,nă,vul,pe lu-nă10 vul-pe11
u5-3
~ mă,tu,ră,flu,re,lin,gu mă-tu-ră10 flu-tu-re11 lin-gu-ră12
+ trenmu munte14 tren31d turn12
+ dulapi dulap11 lup31d pui33
u5-4
o long 3 18 16 1
~ co,pac,clo,pot co-pac10 clo-pot11
u5-5
~ ra,che,tă,șo,se ra-che-tă10 șo-se-tă11
~ te,le,fon,e,fant,ba,nă te-le-fon10 e-le-fant11 ba-le-nă12
~ min,ge,mun,te,lu,nă min-ge10 mun-te11 lu-nă12
u5-6
~ co,roa,nă,al,bi,pac co-roa-nă10 al-bi-nă11 co-pac12
* nasture s 5
u5-7
~ ciu,per,că,foar,fe ciu-per-că10 foar-fe-că11
~ a,vi,on,rici,cre,ion a-vi-on10 a-rici11 cre-ion12
+ caprăe pară41d ceapă11 capră13
u5-8
~ ie,pu,re,vul,pe,pi,si,că ie-pu-re10 vul-pe11 pi-si-că12
~ e,le,fant,te,fon,ba,nă,lon e-le-fant10 te-le-fon11 ba-le-nă12 ba-lon13
u6-1
# animals porcaă rac41d capră11 porc13
# food mureeă mere14 mure21d măr21
u6-2
# sky soarent soare13 stea51d nor22d
# food meerpi mere51d miere14 pere22
u6-3
# body caplmăt talpă13 palmă31d cap11
* pastei s 5
u6-4
o animals 7 20 13
u6-5
# clothes vestăfu vestă15 fustă51d fes33
# animals vulpei vulpe13 leu33d lup41d pui25
u6-6
# winter sanieră sanie12 iarnă21d nea51d
~ mă,nu,șă,că,ciu,lă mă-nu-șă10 că-ciu-lă11
_ lmșz căciuLă ciZmă mănuȘă Mână
u6-7
# school carteiă carte31d cretă15 caiet22
# food ceapăsu ceapă13 supă41d
_ aăâi mÂnă cizmĂ arIci
u6-8
# sky norsae soare13 nor41d
# animals piiscăar arici41d pisică13 rac31 capră11d
u7-1
" lapter lapte Pisica bea ____ din castron.
" cartei carte Seara, mama îmi citește o ____.
" lunas luna Noaptea, pe cer răsare ____.
" zăpadă zăpadă Iarna, copiii fac un om de ____.
* castele s 5
u7-2
" umbrelă umbrelă Afară plouă. Îmi iau o ____.
" cuibr cuib Pasărea stă cu puii în ____.
" meres mere În coș sunt multe ____ roșii.
" patiner patine Pe gheață merg cu două ____.
" somna somn Seara târziu îmi este ____.
u7-3
" mieret miere Ursului îi place mult să mănânce ____.
" dinția dinți Seara mă spăl pe ____.
" covrigi covrigi Am mâncat doi ____ calzi.
+ trenumo munte13 turn22d nor25 tren51d
u7-4
o long 4 20 17 1
" scarăe scară Urc în pom pe o ____.
" săniuță săniuță Cobor dealul cu o ____ iute.
u7-5
" prieten prieten Mă joc afară cu un ____.
" cheiar cheia Deschid ușa cu ____.
" pantofi pantofi Mă încalț cu doi ____ noi.
" soarel soare Dimineața, pe cer răsare un ____ mare.
" mingea minge Arunc la coș cu o ____ mare.
u7-6
" lânăa lână Oaia ne dă ____ moale.
" toamnas toamna Frunzele cad din copaci ____.
* mareio r 6
u7-7
" peșter pește În apă înoată un ____.
" masae masa Mâncăm toți la ____.
* patine p 5
" torta tort De ziua mea am un ____ cu lumânări.
+ steacrhă hartă13 carte31d casă31 stea15
u7-8
" ghiozdan ghiozdan Îmi pun cărțile de școală în ____.
+ ieepurch iepure13 ureche21d perie16 cheie61d cui42d pui11
u8-1
< podcals pod dop cal lac pas sap
" roza roz Purcelușul are nasul ____.
" grădină grădină Bunica are multe flori în ____.
= sacrml sac rac mac lac
u8-2
= calpre cal cap car cer
< carto car rac toc cot
" dulapuc dulap Hainele curate stau în ____.
< dorz dor rod roz zor
u8-3
= masăcr masă casă rasă
< potera pot top era are
" poveste poveste Seara, bunicul îmi spune o ____.
* scaune s 6
u8-4
o gold 5 20 14
" comoară comoară Pe insulă era ascunsă o ____ de aur.
< socar soc cos car rac
u8-5
= nasvpr nas vas pas par
" muzică muzică Dansez când aud ____.
= cornttp corn cort tort port
* corabie r 4
u8-6
" palate palat Regele locuiește într-un ____.
= peermat pere mere mare tare
" coroanăe coroană Pe cap, regele poartă o ____.
< raampod rama amar pod dop
u8-7
= ccuib cui cuc cub
# animals caprăl capră11 rac41d cal11d
" veveriță veveriță În scorbură stă o ____ cu alune.
_ eiua balEnă fUrnică avIon
u8-8
" prieteni prieteni La sărbătoare vin toți ____ mei.
+ barcăots casă15 barcă41d cort44 rac13d tobă21 roată71d
+ steaclu castel11 ceas11d stea31d leu61d
`;

/** What each word is, told without saying it: read out for who does not see its picture, shown on the ladder, said by the friend when a picture is touched. A word a line. */
export const CLUES = `
corn Capra are două pe cap.
arc Cu el trimiți săgeata la țintă.
rac Trăiește în apă și are doi clești.
pod Pe el treci peste râu.
dop Astupă gura sticlei.
sac În el cari cartofi sau nuci.
cal Are coamă și galopează.
lac Apă liniștită, pe care înoată rațele.
cub Are șase fețe, toate la fel.
bec Se aprinde și face lumină.
pui E mic, galben și face „piu”.
lup Urlă noaptea la lună.
nas Cu el miroși florile.
mac O floare roșie de câmp.
leu Are coamă și răget puternic.
ceas Îți arată cât e ora.
dulap În el stau hainele.
cuib Casa păsărilor, sus în copac.
cui Îl bați cu ciocanul.
pat În el dormi noaptea.
casă În ea locuiești.
masă La ea mănânci.
vulpe E roșcată, șireată și are coada stufoasă.
carte Are pagini cu povești.
capră Are barbă, coarne și sare pe stânci.
pară Un fruct galben, mai subțire sus.
pere Fructe galbene, dulci, mai subțiri sus.
cană Din ea bei ceaiul.
stea Strălucește noaptea pe cer.
cort În el dormi la munte.
porc Are nas rotund și îi place noroiul.
tort Are lumânări la ziua ta.
castel Casa cu turnuri a regelui.
nor Plutește pe cer și aduce ploaia.
măr Un fruct roșu care crește în livadă.
barcă Plutește pe lac.
nucă Are coaja tare și îi place veveriței.
vacă Ne dă lapte.
pește Înoată și are solzi.
lună O vezi noaptea, uneori rotundă.
rață Înoată pe lac și face „mac”.
scară Pe ea urci treaptă cu treaptă.
mână Are cinci degete.
coș În el pui fructele culese.
tobă Bați în ea cu două bețe.
găină Face ouă și cotcodăcește.
stilou Cu el scrii cu cerneală.
urs E mare, blănos și îi place mierea.
banană Un fruct lung și galben, pe care îl cojești.
soare Ne încălzește ziua.
balon E umflat și zboară dacă îi dai drumul.
ceapă Te face să plângi când o tai.
cheie Cu ea deschizi ușa.
arici E mic și plin de țepi.
hartă Îți arată drumul spre comoară.
turn O clădire înaltă, cu trepte multe.
tren Merge pe șine și are vagoane.
munte E foarte înalt și are zăpadă în vârf.
minge E rotundă și sare.
robot O mașină care merge și vorbește.
morcov E portocaliu și îi place iepurelui.
pisică Toarce și prinde șoareci.
furnică E mică și harnică și cară firimituri.
balenă Cel mai mare animal din mare.
mătură Cu ea strângi praful de pe jos.
fluture Are aripi colorate și a fost omidă.
lingură Cu ea mănânci supa.
copac Are trunchi, crengi și frunze.
clopot Sună „ding-dang”.
rachetă Zboară până la stele.
șosetă O pui în picior, sub pantof.
telefon Sună și vorbești la el.
elefant E uriaș și are trompă.
coroană Regele o poartă pe cap.
albină Zboară din floare în floare și face miere.
ciupercă Crește în pădure și are pălărie.
foarfecă Cu ea tai hârtia.
avion Zboară pe cer cu oameni în el.
creion Cu el desenezi, iar vârful se ascute.
mănușă Ține mâna caldă iarna.
căciulă Ține capul cald iarna.
cizmă O încalți când plouă.
ureche Cu ea auzi.
iepure Are urechi lungi și sare.
perie Cu ea îți aranjezi părul.
roată E rotundă și se învârte sub mașină.
cap Pe el porți căciula.
car Îl trag boii, plin cu fân.
cer Acolo sus zboară păsările.
rasă Ciobănescul e o ____ de câine.
vas Plutește pe mare. Sau stă pe masă, cu supă în el.
pas Când mergi, faci un ____ și încă unul.
par Un băț gros, înfipt în pământ.
port Acolo se opresc vapoarele.
mere Fructe roșii, mai multe.
mare Apa sărată unde mergi vara.
tare Piatra nu e moale. Piatra e ____.
cuc Pasărea care își spune numele.
`;
