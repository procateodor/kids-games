import type { Classes } from './forms';

/**
 * The Romanian words the game knows, written by hand for it: what a child of four to ten hears at home, in the yard and
 * in stories. Small letters, one space between. The first list is what the friends point at and what the endless crate
 * is laid with; the second holds good words that are only taken when a child finds them.
 */
export const COMMON = `
ac an ou om pai pui pom măr nuc nas cap dop ceas lac cal rac sac pat cort urs lup miel mic mare mult lapte pâine unt ouă miere zahăr sare
oaie iepure cățel câine pisică vacă bou porc țap capră găină cocoș rață gâscă curcan ied iezi mânz ponei măgar cerb vulpe arici veveriță șoarece cârtiță broască șarpe melc râmă
pește păstrăv rechin balenă delfin focă pinguin urși leu lei tigru zebră girafă elefant maimuță cămilă panda papagal vultur bufniță barză lebădă cuc corb rândunică vrabie
furnică albină viespe fluture gărgăriță greier păianjen țânțar muscă omidă licurici libelulă pasăre puf pană cioc aripă coadă labă gheară blană corn coarne bot
pară prună cireașă vișină caisă piersică fragă căpșună zmeură mură afină strugure lămâie portocală banană ananas pepene nucă alună castană ghindă fruct
morcov ceapă usturoi cartof roșie ardei varză salată castravete dovleac porumb fasole mazăre ridiche spanac legumă supă ciorbă orez paste brânză caș iaurt smântână
pizza clătită tort plăcintă prăjitură biscuit covrig gogoașă cozonac turtă dulceață gem ciocolată bomboană înghețată suc ceai apă cacao chec
masă scaun dulap ușă geam casă cameră pod scară balcon covor perdea oglindă lampă bec vază tablou sobă cuptor frigider chiuvetă robinet cadă duș săpun prosop perie pieptene
farfurie lingură furculiță cuțit cană pahar oală tigaie ceainic borcan sticlă castron capac coș cutie ladă găleată mătură cârpă făraș cheie lacăt sfoară ață nasture foarfecă
carte caiet creion pix gumă penar ghiozdan tablă cretă hârtie culoare pensulă acuarelă lipici riglă desen literă cuvânt număr poveste școală clasă bancă elev coleg temă pauză
minge păpușă ursuleț cub cuburi puzzle zmeu balon roată mașină tren avion barcă vapor bicicletă trotinetă sanie patine leagăn tobogan nisip găletușă lopată robot titirez joc joacă
tobă pian chitară vioară fluier trompetă nai clopot clopoțel cântec dans muzică notă sunet
soare lună stea stele cer nor nori ploaie zăpadă vânt fulger tunet curcubeu ceață gheață fulg fulgi brumă rouă umbră lumină aer foc fum scânteie
munte deal câmp pădure poiană luncă râu plajă val valuri insulă izvor cascadă peșteră potecă drum piatră pietre pământ noroi
copac tei stejar brad salcie plop mesteacăn frunză frunze ramură creangă rădăcină floare flori lalea trandafir ghiocel narcisă zambilă crin mac margaretă păpădie iarbă trifoi mușchi ciupercă spic grâu sămânță boboc petală tulpină
familie jucărie jucării părinți mamă tată bunic bunică frate soră bebe copil copii fată băiat prieten vecin oameni unchi mătușă văr rege regină prinț prințesă zână pitic uriaș cavaler castel coroană dragon balaur vrăjitor baghetă comoară cufăr
păr ochi ureche gură dinte dinți limbă gât mână mâini deget degete burtă spate picior picioare genunchi umăr cot talpă obraz frunte gene inimă barbă
haină haine rochie fustă pantaloni cămașă tricou bluză pulover geacă palton fular mănuși căciulă șapcă pălărie șosete pantofi ghete cizme papuci curea buzunar umbrelă rucsac ochelari pijama
bun bună mici mică nou nouă vechi înalt scund lung scurt lat gras slab greu ușor cald rece dulce acru amar sărat moale tare curat murdar plin gol frumos urât vesel trist cuminte harnic leneș iute încet rapid blând
roșu verde galben albastru alb negru maro roz mov gri auriu
unu doi două trei patru cinci șase șapte opt zece sută
zi zile noapte seară dimineață prânz azi ieri mâine ani oră ore vară iarnă toamnă primăvară
iubește ajută deschide închide aduce pleacă sărută zâmbește merge vine fuge zboară înoată cade urcă coboară doarme mănâncă bea râde plânge cântă dansează desenează scrie citește vede aude miroase gustă simte spune strigă ascultă dă ia pune ține caută găsește face taie lipește coace spală udă crește sapă plantă
parc curte grădină sat oraș stradă bloc fermă grajd coteț cuib vizuină stup fân gard poartă fântână moară tractor căruță plug
autobuz tramvai metrou camion taxi gară port far semafor pilot marinar doctor bucătar brutar pompier fermier pictor cosmonaut rachetă planetă
cadou colind urare glob steluță sărbătoare lumânare
dar da nu eu tu el ea noi voi ei ele aici acolo sus jos sub pe lângă după cine ce unde când bine rău sau și
`;

export const ALSO = `berbec berbeci berbecul căprioară căprioare căprioara șerpi șarpele șerpii bizon bizoni vidră vidre vidra gâște apar apare ciur clape clapă doua plata plătit treci treacă adoră adora scamă mersul iepe 
place placă plăci plăcea plac pare părea păream parcă ori oară lan lanuri ceri cuier cuiere cuierul zor cam mantă manta mantie marcă marca merii ploua tune turmă turme turma sera sita site rată rate roti rotit rotea rotește toartă toarta toarte tartă tarta tarte toca toarc pita pion pioni pile carie carii alese aleși alege alta altor alun apăr apăra apere apără ara ară arie arini crea creat creată create creez coastă coasta coaste certa cearta nare ier ierte iert ierta iartă bască pase pante panta repet repeta repetă repete clare stare stări usca aceri caier
kiwi koala acasă crap cum fag ace aceea acei acel acela acest aceste acră act acte actor actori acum ai al alai albe albi albine albă alea aleargă alee aleg alei alerg ales alt alte altul altă aluat alune alți am ambulanță amic amici amurg anii animal animale antenă apa ape aplauze apoi aproape apropo apus apărător apăs ar aragaz arată arbore arbori arc arcuri arcuș arcă arde are ariciul arin aripi armonică aromă arte artist artă arțar as asfalt asta aste astăzi atent atinge au aud august aur aurul autocar autor avar avea avem avioane așa
bac baie bal baltă ban bani bare bară bat bate beci becuri bici bile bilă boabe boabă boală bob boi bolnav bon borș bradul bravo brazi braț brațe broaște brâu brățară bucată bucurie bucăți bule bulgăre bulgări bulă buni burete burghiu buric but butoi buton butuc buze buză băi bălți
ca cai caii caldă cale calea calm calmă calul cana car caracatiță caramelă care carne cartea cartofi cară casa cască case casele castele cat cea ceafă ceartă ceară ceața cei cel cele cepe cerc cercei cercel cercuri cere ceruri ceva chei chem chibrit chitare cină cioară ciob ciocan ciocane ciorapi ciot circ cireș cireșe citi cizmă clar clară clasa clase clei clește clop clovn clovni coajă coală coamă coapsă coaptă coase coasă coate coc cocor cod codru coif colac coli colibă colț colți compot comă con conuri copt cor corabie coral coruri corăbii cos costum covată coșuri crab cracă creastă creață crede cremă creste creț crud crudă cu cuburile cui cuie culcă culege cumpără cupe cuptoare cupă curaj curată curg curge curios curs cursă cură cute cutii cât câte câteva câți că căi căni cărare cărămidă cărți căsuțe căsuță
dai daruri date dată dau de dealuri decor degeaba delfini des deschis desert deși din dirijor doamnă doar dor dorm dormi dovlecel dovleci drag dragă dreaptă drept drojdie du duc duce dud dude dulapuri dulci dune dună dur dură dus
ecou elan elevă era eroi erou este et etaj exact ești
fac falcă fanion fapt fapte farfurii față feli felie felii felinar feliuță fete fețe fi fie fier fiert fierăstrău fii fiică fir fire firimitură fiu floarea floc fluturi foaie foame foarte focuri foi folos fost fotografie frați frică frig frige frunți frâu fugi fugă fundițe fundă funie funii furnici furtun furtună fus fusta fă făină
garduri gata gaură gaz geantă genți ger ghem ghid ghinde glas globuri glume glumă goală gogoși graba grabă grasă grea grilă grindină groapă groasă gropi gros grup guler guri gust gustare gușă gând gânduri gălbenuș găuri
hai ham hamac hambar hamster hartă hop horă hotel humă hărți
iar iarba iată iau iaz icre idee idei iepuri iese ieși ieșire inel inele inimi insecte intrare intră iută
jar jocuri joi jumătate jurnal
la laci lacrimi lacrimă lacul lacuri lampa lanț lanțuri laptele larg largă larmă las lase lasă late latră lată laur lași le leac lebede legat legătură lemn lemne lene lesne lesă leuștean liber liberă librărie liceu lift liliac lilieci lin linge linguri lingurițe linie linii lină lipsă lista listă litere litru lob loc locuri lopeți lor lot luat luci lucru lucruri lui lume lumea lumini luna lunar lungă luni lupul lustră lut lână lămpi lături
mai mal malul maluri mama mami mari marionetă marți masa masca mască matur maturi mea meci mei melci mele melodie meniu mere merg meri mers mesaj mese meu mi mia miau mie miei miercuri mierlă miez mii mijloc mil milă mine minte minune minut mirare mire mireasă mișcă mod modă mop mopuri morcovi moș moși moț muc multe mulți muncește muncă munți mure mut mută mușcată mușcă mușețel muște mâl mâțe mâță mărul mătase
naiuri nani nap napi nară nasturi naș nea neam neted nicio nimic ninge nins ninsoare ninsori nisipul nod noduri nopți nora normă noroc norul nostim note nouri nuca nuci nufăr numai nume numere nuntă nutreț nări
oaia oala oale oare oase oaspeți obiect oblu obosit obraji ocean ochean ochelar ocol oferă ogor oi olar omleta omletă omul omuleț omăt opri or orar orașe ordine orice orz os ospăț ouat ouăle oval ovăz oțet
pace pachet pagini pagină palat palme palmă pandă panglică panou pantof pantă papuc par pari parte pas pasă paturi pată pași pene pepeni pere perete pereți peri perle perlă perne pernă pete petec petic petrecere picur picătură piele piese piesă pieton piftie pilaf pilă pin pini pirat pirați pisic pisici pisoi pită piure plan plante planuri plase plasă plată plic plicuri plimbare plină plisc ploaia ploi plopi plus plută poame poamă poate poduri poet poezie pol poli pomi pompă pomul popas popice popor porci porți pot potcoavă poze poză poșta poștă poți praf praz prea preș pricină prieteni primul prin prinde prins prun prune pruni pun punct puncte pungi pungă punte punți pup pupic pupici pupă pur purice purici pură putere puțin puțină pâlnie pâlnii pânze pânză păduri păpuși părți păturică pătură păun păuni
rachete raci raclete radieră radio raft rafturi rag rama rame ramuri ramă ranița rană ranță rar rară ras rasă raze rază rața rațe rea reci regi rele ren reni repede rest rezervă rețetă roade rochii rod roi rol romb ros roze roză roșii roți rufe rufă rugină runc rup rupe rută rând rândul rânduri râs râsete rât râul râuri rădăcini răsărit rățușcă
sa saci sale salt salturi salut sală sar sari sate scai scama scame scaune scenă sclipici scoabă scoarță scoate scoici scoică scop scor scorbură scufiță scut scute scuturi scări se seacă seamă sec semn semne sendviș senin serbare sere seri serial sertar seră set sete sfat sfaturi sfârșit sirop sită slabă slănină smoală smochină snop snopi soarele sodă soi solzi somn somnoros somon sorbet sorcovă sori sos sosuri spațiu spice spin spini sport spumă spăl stai stat stau steag steaguri steaua stejari stivă stol strop stropi strung struț struți stuf stupi stânci stâncă stânga stă sucuri suflă sul suluri sun sunt suntem sună supe sur surori surpriză surâde surâs sute să săgeată sălbatic săli sănii sănătos săptămână sărut său
ta tabără tac tace taci tacâm tai talc tale tapet tari tata tați te teacă teatru telefon telescop televizor teme tenis tigri timbru timp tine tip toacă toamna toarce toate tobe toc tocană ton toni top topor tors torturi tot toți trage traistă treabă treaptă trec trece trenuri trepte trio tristă triunghi triști troc trompete trup trupă tub tuburi tuna tunel tuns tur turn turnuri tură tuse tușă tânăr târg târziu tăciune tău
ud uda uger uimit uite ulcior ulei uliță ulm ultim uluit umbre umed umeri umplu un una undiță undă unghie unghii uni unic unii unul ura urma urme urmă ursa ursuleți urzică urșii uscat uscată utile ușa uși ușoară
vaca vaci vad vai vale valiză van var vas vase vatră vată vazele veche ved vedere veni vers versuri verzi vest veste vestă vești viață vie vierme viermi viespi vii vin vioi viori vis visa vise viu vișin vișine viței vițel volan volei vopsea vor vrea vreau vrej vreme vulcan vulpi văi
zahar zale zar zare zaruri zbor zboruri zebre zgomot zic zicală zice zid ziduri zmei zmeie zona zonă zori zumzet zvon zâmbet zâmbi zâne zău
îmi în îngheț întreb învață îți
șa șal șaluri școli șef șes șir șiruri șnur șnururi șoc șold șop șopti șopârlă șorț șosea știe știu știucă ștrand șuier șura șurub șuruburi șură șă
țarc țară țeapă țeavă țel țepi țestoasă țintă țipă țipăt țuguiată țurțur țurțuri țăran țări
`;

/** The endings: masculine nouns, neuter ones in -uri and in -e, feminine ones in -e and in -i; adjectives; verbs as „adun”, „desenez”, „citesc”, „locuiesc”. */
export const CLASSES: Classes = {
  M: ['', 'i', 'ul', 'ii'], N: ['', 'uri', 'ul', 'urile'], R: ['', 'ri', 'l', 'rile'], E: ['', 'e', 'ul', 'ele'], F: ['ă', 'e', 'a', 'ele'], G: ['ă', 'i', 'a', 'ile'], I: ['ie', 'ii', 'ia', 'iile'],
  A: ['', 'ă', 'i', 'e'], T: ['t', 'tă', 'ți', 'te'], O: ['os', 'oasă', 'oși', 'oase'],
  VA: ['', 'i', 'ă', 'ăm', 'ați', 'e', 'at', 'a'], VT: ['t', 'ți', 'tă', 'tăm', 'tați', 'te', 'tat', 'ta'], VZ: ['ez', 'ezi', 'ează', 'ăm', 'ați', 'eze', 'at', 'a'],
  VS: ['esc', 'ești', 'ește', 'im', 'iți', 'ească', 'it', 'i'], VI: ['iesc', 'iești', 'iește', 'im', 'iți', 'iască', 'it', 'i'],
};
export const FORMS = `
= paiul unor unui unei pal/id,idă,izi,ide
F min pil
= copila mamei tatăl verii mustață mustața mustăți călcâi călcâiul călcâie spatele baia băile canapea canapele canapeaua rodie rodii rodia sarmale sarma oile măgar/,i,ul,ii ciori cioara ghiocei ghioceii acuarele
acuarela eleva eleve elevele gâlgâie ceată cete ceata cerem cereți cerut cereale cerealele catalog catalogul bunicuță bunicuțe bunicuța butelie călimară cățăra cățărat cațără coturi culoar culoarul curgea final
finală finale finalul frământ frământă frământat frământa freacă frecat frunziș frunzișul furtuni furtuna furtunile gimnastică grăunte grăunțe interes întunecă învățau jaluzele jur jurul logică lungime machetă
mărgică medalion melodioasă merișor mim mimi mineral mulțumită murdărie muzee muzeele naiul necaz necazuri necăjit necăjită ochelarii ordin orzul ovăzul sala sforile sfori surioară surioare surioara șotron
șotronul știuci știuca știucile taler talere talerul trotuar/,e,ul tunele urări urarea voie vopsele vopseaua vulpoi vulpoiul vulpiță vulpițe vulpița zeci zoo încăpător păsăruică păsăruica păsăruici
mieluș/el,ei,elul mielu/ț,ți,țul,ții cărticică cărticica cărticele lăcușor podeț podețe podețul pomișor/,i,ul trenuleț/,e,ul bilețe/l,le,lul punctuleț cerculeț/,e pătrățe/l,le băiețe/l,i,lul,ii mămică mămici
mămica tătic tătici tăticul tati bubă bube buba plastur/e,i,ele,ii doctoriț/ă,e,a asistentă asistente asistenta amiază amiaza curcubeie curcubeul fulgușor/,i,ul crivăț crivățul beteală beteala colindător
educatoare recreați/e,i,a diplom/ă,e,a uniform/ă,e,a arbitr/u,i,ul antrenor/,i,ul handbal patinaj ciclism alergare alergări alergarea domino leapșa leapșă coardă aragazul chiuveta chiuvete viespea violeta
garoaf/ă,e,a,ele iris iriși mușcat/ă,e,a begoni/e,i,a orhide/e,ea busuioc busuiocul pătrunjel cimbru cimbrul prazul broccoli guli/e,i,a năut năutul linte lintea căpșunile ananasul ananași mango avocado
smochin/ă,e,a,ele curmal/ă,e,a,ele grepfrut clementină clementine coacăz/ă,e,a,ele agriș/ă,e,a,ele apel apelul apeluri breton bretonul chifte/a,le,aua chimono clinchet distractiv diverse duri expoziție expres
fior fiori fioros flotă franjuri funicular liră lire maestru maestrul magnetic magnetică maimuțoi mansardă mansarda mat mată membru membri membrul ministru mobil optulea ouțe opal opale ornat gustări gustarea
câteodată cumpărător balansul scârțâi scârțâie scârțâit scârț mârâi mârâie mârâit lătratul nechează necheza nechezat mugi muget mugetul behăit sâsâie sâsâi bâzâie bâzâi bâzâit croncănit cârâit piui piuie piuit
măcăne măcăit mămăruță mămăruțe mămăruța cosaș cosași aripioară aripioare antene antena înotătoare cochilie cochilii sclipi sclipește sclipesc sclipit sclipitor scânteiază licărește licări licărit pâlpâie pâlpâi
pâlpâit apusul zorile zăngănit verdele roșul galbenul negrul albul grena turcoaz indigo crem maronie maronii nuanță nuanțe răgaz răsfoi răsfoiește răsfoit ascunziș ascunzișul pitulat pitit pitită pituli piti
ghemui ghemotoc cocoloș cocoloașe cocoțat cocoța zbenguie zbenguit țopăială hârjoană hârjoni năzbâtie năzbâtii trăsnaie trăsnăi șotie șotii șotia farse farsă farsa glumețul
M abur ajun/,ul broscoi/,ul ciulin/,i,ul,ii dafin fagur/e,i,ele,ii gimna/st,ști,stul,știi graur gospodar înotător fotbali/st,ști solist/,ă soli/ști galoș ciucur/e,i,ele,ii cleșt/e,ele,ii paznic păun portar pupic
schior soț student/ studenț/i vulcan toboșar biban bivol boboc crevet/e creveț/i fruntaș fugar/,i mierloi/,ul pionier/,i pistru/i,iat șiret/ rățoi/,ul străjer/,i jongler trubadur/,i patinator inventator
iubitor/,i,ul vijelie/ zurgălă/u,i cimpoi/ cobai/,ul piton peruș păstrăv
N aluat/,ul binoclu/,ri carnaval/,ul cauciuc cor cric ger/,ul horn joben/,e,ul,ele festival film/,e,ul,ele furtun gheizer/ ghinion/,ul imn jgheab/,uri juriu/,l lichid/,e,ul mălai/,ul mixer/,e,ul mucegai/,ul
miez/,ul muștar/,ul năsuc nectar/,ul orizont/,ul oțel/,ul oxigen/ peron/,ul piper/,ul piure/,ul plai pluș/,ul podium/,ul polei/,ul popas portbagaj/ ritm răspuns sprijin/,ul spațiu/,l șah/,ul șervețel/,e
șiret/,uri,ul șurub talent/,e,ul,at,ată,ați teren termos tic tictac transport tufiș vals vifor/ zigzag zero/ curent/ chioșc clei/,ul cosmos/,ul bumbac/,ul bronz/ avânt/ album/,e,ul,ele mărar/,ul magiun/,ul
lut/,ul mijloc/,ul leac blug/i balet/,ul baschet/ fard/ refren/,e,ul proiect/,e,ul geamantan pătuț parchet/ parbriz/ polonic/ profil/ respect/ săniuș/ semnal/,e,ul tabel/,e tambur/ tichet/,e topaz/ trapez/
tranzit/ troian/ tropot/,e umor/ unghi urcuș violet/,ă,e volum/,ul zarzăr/,e
E calcul cântar cârlig drapel echer examen furnicar kilogram/,e material/,e mister paravan portofel/,e,ul săculeț/,e troleibuz/,e caiac/,e,ul calendar cotlet cărucior/,ul cărucioare
F balt/ă,a băl/ți,țile busol capcan coam coleg cunun/ă,a,i dam foiț fosil/ă,e,a gâsculiț furnicuț gentuț glazur/ă,a hainuț gelatin/ă,a dat curb lav/ă,a lavand/ă,a lapoviț/ă,a locomotiv/ă,e marmur/ă,a ment/ă,a
noptier odihn/ă,a org/ă,e,a pân/ză,ze,za,zele parad pastil pedal peluz pilul piramid planș plapum/ă,a pleoap plut poft pomp/ă,e,a,ele porecl/ă,e potcoav poz pozn priz rotiț rud ruf rulot scuz/ă,e,a,ele
scufiț/ă,e,a spiral spaghet/e,ele stân sfecl/ă,e,a săniuț sut/ă,e,a,ele șuviț ștampil teras tuf trup/ă,e,a,ele țelin/ă,a ușiț vitamin/ă,e,a văcuț zdrenț/e pietricel/e,ele brioș budinc/ă,i,a bordur/ă,i,a
burtic/ă,i,a caravan combin cordeluț/ă,e cupol degetar/ fanfar găinuș gimnast/ă,e lopățic/ă,a mandolin/ă,e matematic/ merind/e,ele mirodeni/i oiț pantomim/ă prăjin/ă,i prăpasti/e,a puicuț rogojin/ă,i stof/ă,e,a
sufrageri/e,a,i viț/ă,a vrăbiuț colind țărăncuț
G copc/ă,a,i bibliotec/ă,i,a coafur cusătur garnitur gospodin/ă,e,a gălușc/ă,a pictur pung tăietur băutur scul/ă,e,a,ele broșur
I adier/e,i,ea amintir/e,i,ea bogăț direcț distracț/ie,ii invitaț/ie,ii,ia ging împărăț/ie,ii,ia lăcomie/ porț pâln păstaie/ păstăi/ scuf soț vanil/ie,ia vijel/ie,ii,ia victor/ie,ii,ia vecinăt/ate drojd/ie,ia
frizer/ie,ii,ia nevo/ie,i,ia oda/ie,ia cla/ie,ia
VA respir umfl/u,i,ă,ăm,ați,e,at,a cultiv scuz răsfăț/,at,ată
VT împrumu invi
VZ oft dur/ează,at,a distr calcul/ez,ează,at,a rul semn/ez,ează,at,a pas/ez,ează,at,a ordon/ă,at,ată,ate dirij/ez,ează,at,a vibr/ează travers/ez,ează,at,a regl/ez,at,a frân/ez,ează,at,a gâfâi/,e,t
VS cântăr ciocn/esc,ește,it,i clăt cloc/ește,it,i gol gon măr murdăr/esc,ește,it,i nimer/esc,ește,it,i potol prăj răc serv/esc,ește,it,i socot/esc,ește,it,i tuș vops zugrăv/esc,ește,it,i târ/ăsc,ăște
pocn/esc,ește,it,i săpun/esc,ește,it,i mărunț/it,i sporovăi/,e,t trăncăn/esc,ește,i clocot/esc,ește,i cuceri/,t foșn/esc,ește,et,i fream/ăt,ătul lipăi/,e,t
A brusc/,ă călduț complet/,ă,e compleț/i direct/,ă,e falnic original/,ă,e opus/,ă muzical/,ă,e marin practic/,ă,e precis/,ă,e rumen/,ă,e,i sălbatic sincer stâng/,ă,i,a șaten/,ă,i util verzu/i,ie zdravăn/
solid/,ă,e splendid/,ă,e tropical/,ă,e naiv/,ă,i,e urgent/,ă,e fals/,ă,e grijuli/u,e,i mijloci/u,e,i năstrușnic/ cunoscut/,ă pestriț/,ă,i,e feroce/ vestit/,ă,e ciufulit/,ă,e ghemuit/,ă,e zgribulit/,ă
T crocan masca îndrăgi înfometa/t,tă încolăci/t,tă desena prăji răguși/ talenta/ ordona/ grămădi/t,tă înnora/t,tă obișnui/t,tă,ți,te nevăzu/t,tă,ți,te zgâria/t,tă,ți,te rup strica rănit/ topi vopsi
văzu/t,tă,ți,te ascun/s,să,se,și închi/s,să,se,și deschi/s,să,se,și întin/s,să,se,și desfăcu/t,tă,ți,te aprin/s,să,se,și stin/s,să,se,și învin/s,să,se,și ajun/s,să,se,și ar/s,să,se,și sco/s,asă,ase,și
O gălăgi/os,oși furi păr plo/ios,ioasă,ioși,ioase seri sfi cremos/ făin/os,oasă cărnos/ unsur/os melodi/os,oși dinț cleios/
= adică aramă arama ard ardeți arzi ardă ardem arta artele asemenea băț bățul bețe bețele bej bibelou bibelouri blana blănuri blănița blăniță boltă bolta bolți bordei briză briza boturi botul botic boticul
călare cârlionțat cinema cinste cinstea coaja coji cojile corzi coarda corzile cocă coca computer computere confetti contra crapă crăpa crăpat creștere creșterea cumsecade cuibușor decât deltă delta depărtare
depărtări deseară diminețile distanță distanțe distanța doare durea durut dornic dornică dos dosul dovadă dovezi dovleacul dreapta dulciuri dulciurile duios duioasă exercițiu exerciții există exista fapta faptă
farul faruri farurile farmec farmecul firimituri fiul fiii flamingo fleac fleacuri floricea floricele floricică fotbal fotbalul foto fuga fulgeră frumusețe frumuseți fuse gaura găurile gălăgioasă ghidon ghidonul
ghidușă ghiduș ghiduși globuleț globulețe grâne gris grisul grohăi grohăie grohăit guturai guturaiul halva halvaua hrană hrana hublou hublouri hubloul iederă iedera iglu ineluș inelușe interior invers izvoraș
încredere încălța împăca împacă împăcat împrăștie împrăștiat încui încuie încuia încuiat îndată îndoit îndoaie îndrăgesc îndrăzneț îndrăzneți înghesuit întâmplă întâmpla întâmplat înțeapă înțepa înțepat înving
învinge învingem îmbrățișa îmbrățișat îmbrățișez jambon judo karate ketchup kilometru kilometri centimetru centimetri lăptișor laud lauzi laudă lăudat lăuda lăudăm lenea lespede lespezi levănțică litoral locaș
locașul lucitor lucitoare lucrare lucrări lucrarea luminiș luminișuri luntre luntrea macara macarale macaraua macaroane macaroană măceașă măceșe măcelar maia maimuțică mângâiere mângâieri mănunchi matematică
măsuță măsuțe mieuna mieunat mila milion milioane miorlăi mireasmă mititel mititică mititei mititele moțul moțuri mulțime mulțimea mulțimi mușamale musaca nervos nervoasă nervoși niște noile nuia nuiele nuiaua
oac cotcodac cucurigu piu mu groh chiț bâz bau pleosc oarecare odată omușor paie paiele palate palatul pana penele pansament pardon partener pasta pastă paza pază păcăleală păru părut permis permite perus petice
peticul picnic pieptăn piaptănă pieptănat pieptăna pieptănăm pilotă piranha pivniță pivnițe plastilină plat plați plate platou platouri povară poznaș poznașă poznași prăjitor presă priveliște puntea pustiu
pustie puteri puterea purtăm purtați poarte purtat purta raion raioane răbdare răbdător rabdă răceală răcoare răget rămurică rămurele răsar răsare răsări răstoarnă răsturna răsturnat remorcă remorci rogvaiv role
ronron rotocol rotocoale rucsacuri saltea saltele salteaua sapa scoală scoli scol sculat scutec scutece scenariu schimbare seif sfârșitul soluție soluții socoteală speranță speranțe sprijină sprijini sprijinit
supărare șade șed șezi ședem ședea șezut șnițel șnițele șopron știre știri știrea știință tacâmuri târâie târî tăcere tăcerea tăiței tăietor telecabină telegraf termometru tetină tiptil tocător tonă tone trăsnet
trăsnete trecere trecerea trecut trecută tremurici tunsă tunde tunsoare turturea turturele tusea uimire ulcică urale urcior văpaie velier vâsc vâslaș velur venire venirea violoncel viorea viorele vorbăreț
vorbăreață vreo vreun vreuna vreunul vraf vrajă vrăji vraja zadar zarvă zarva zăngăni zâmbitor zâmbăreț zbârlit zgârie zgâria zornăi zornăie zumzăi zumzăie zurliu zurlie zorele cincizeci șaizeci șaptezeci
optzeci nouăzeci patruzeci cinciului jumătatea întregul dublu dublă triplu eraseră fusese câțiva cutare celălalt cealaltă niciun oricâte oricât dincolo dinspre dimpotrivă împrejur îndărăt înăuntrul poimâine
alaltăieri clești săt/ean,eni,eanul,enii magician/,ul magicieni/,i uliu zimți/,i spații solizi splendizi cunoscuți vestiți zdraveni zdravănă zdravene troiene zăvor zăvoare tipar/,e,ul,ele viscol/,e,ul,ele frișcă
frișca seceră secera găluște clăi odăi odăile pădurice pădurar/,ul,i gurman/d,dă,zi,de puic/ă,e,a pui/uț plăpumi studio
= ție vouă mă ne vă îi îl își fără peste între înainte înapoi înspre spre până printre dintre către despre nici câtă atât atâta atâtea atâția deci atunci departe devreme curând degrabă deodată deloc deseori
desigur afară înăuntru dedesubt deasupra alături mereu niciodată uneori destul chiar sigur pa poftim hopa hei haide haideți unsprezece douăzeci treizeci doilea treia ultimul ultima ultimii prime aceasta acesta
această acești același aceeași acea aia ăla ăia ăsta ăștia astea astfel altfel alții altele altcineva cineva oricare oricând oricine oricum oriunde nimeni nicăieri undeva cumva totuși totdeauna tocmai zilnic
probabil abia măcar dacă fiindcă pentru căci încă iarăși însă încolo încotro încât numaidecât împreună amândoi amândouă nostru noastră noștri noastre dumneata dintâi întâi erați aveam vei va vom veți aș ați voia
voiam voiai trebuie trebuia făcea făceau venea mergea știa stătea dormea dormeau râdea plângea zicea spunea citea scria fugea trăia vorbea privea iubea credea auzea ținea jucau mâncau dansau lătrau vineri
sâmbătă duminică ianuarie februarie martie aprilie iunie iulie septembrie octombrie noiembrie decembrie frigul pantalon sandvici sandviș acoperiș cașcaval șuncă cenușă cenușa cerneală cerneala zmeura mătasea
setea foamea teamă teama vata frica tristețe dragoste dragostea iubire iubirea fericire fericirea întuneric adevăr adevărul curățenie pielea căpșuni prăpastie văzduh nămol nămolul noroiul marțipan cacaua unora
altora oricui tuturor fiecare acvarii iepele șorice/l,i,lul,ii hipopotam/,i poliți/st,ști,stul,știi denti/st,ști,stul,știi piani/st,ști,stul,știi cicli/st,ști,stul,știi sâmbur/e,i,ele,ii castrave/te,ți,tele,ții
bărba/t,ți,tul,ții biscui/t,ți,tul,ții trunchi/,uri,ul car/,e,ul,ele num/ăr,ere,ărul,erele păr/,ul schi/,uri,ul,urile fotoli/u,i,ul,ile premi/u,i,ul,ile acvari/u,i,ul,ile fluvi/u,i,ul,ile pâr/âu,aie,âul,aiele
cap/ăt,ete,ătul,etele g/eană,ene,eana,enele sprânc/eană,ene,eana i/apă,epe,apa,epele acade/a,le,aua como/ară,ri,ara,rile g/eantă,enți,eanta,ențile liv/adă,ezi,ada,ezile femei/e,,a,le frun/te,ți,tea,țile
f/ață,ețe,ața,ețele fl/acără,ăcări,acăra,ăcările poi/ană,eni,ana,enile lini/e,i,a,ile buc/ată,ăți,ata,ățile p/arte,ărți,artea,ărțile margin/e,i,ea,ile ț/ară,ări,ara,ările ide/e,i,ea,ile greș/eală,eli,eala,elile
căr/are,ări,area,ările v/ânătă,inete,ânăta,inetele ridich/e,i,ea,ile dorinț/ă,e,a,ele t/avă,ăvi,ava,ăvile vi/ață,eți,ața,ețile vrem/e,ea,uri nume/,le oprir/e,ea,i pijama/,le,ua b/andă,enzi,anda,enzile ceaș/că,ca
cești cloș/că,ca cloști com/andă,enzi,anda,enzile c/orabie,orăbii,orabia,orăbiile cr/eastă,este,easta,estele durer/e,i,ea,ile grăm/adă,ezi,ada,ezile grin/dă,zi,da,zile m/ască,ăști,asca,ăștile
mărg/ea,ele,eaua,elele mărim/e,i,ea,ile minun/e,i,ea,ile mir/easă,ese,easa,esele n/ară,ări,ara,ările nun/tă,ți,ta,țile p/ată,ete,ata,etele părer/e,i,ea,ile plimb/are,ări,area,ările r/ană,ăni,ana,ănile
rățuș/că,te,ca,tele scânte/ie,i,ia,ile șose/a,le,aua,lele tab/ără,ere,ăra,erele tr/eabă,eburi,eaba,eburile tr/eaptă,epte,eapta,eptele ț/eavă,evi,eava,evile un/ealtă,elte,ealta,eltele vest/e,i,ea,ile
voc/e,i,ea,ile z/eamă,emuri,eama gutu/ie,i,ia,ile cărămi/dă,zi,da,zile ghicit/oare,ori,oarea,orile imagin/e,i,ea,ile intr/are,ări,area,ările ieșir/e,i,ea,ile întâlnir/e,i,ea întâmpl/are,ări,area
întreb/are,ări,area,ările mișc/are,ări,area,ările nins/oare,ori,oarea,orile nout/ate,ăți,atea privir/e,i,ea sărbăt/oare,ori,oarea scris/oare,ori,oarea,orile min/te,ți,tea petrecer/e,i,ea vânzăt/or,ori,orul
bunăt/ate,ăți,atea vrăjit/oare,oarea profes/oară,oare,oara răspl/ată,ăți,ata viteaz/,ul viteji vitejii arbor/e,i,ele,ii ghimp/e,i,ele,ii bulgăr/e,i,ele,ii cărbun/e,i,ele,ii giner/e,i,ele ciorchin/e,i,ele,ii
puric/e,i,ele,ii vierm/e,i,ele,ii oaspe/te,ți,tele,ții codr/u,i,ul,ii cactu/s,și,sul,șii zimbr/u,i,ul,ii metr/u,i,ul,ii litr/u,i,ul,ii teatr/u,e,ul,ele cadr/u,e,ul,ele centr/u,e,ul,ele exempl/u,e,ul,ele
timbr/u,e,ul,ele obicei/,uri,ul mamu/t,ți,tul,ții magne/t,ți,tul,ții astronau/t,ți,tul,ții acroba/t,ți,tul,ții împăra/t,ți,tul,ții diaman/t,te,tul,tele atle/t,ți,tul,ții muzican/t,ți,tul,ții gigan/t,ți,tul,ții
ghi/d,zi,dul,zii leopar/d,zi,dul,zii mărțiș/or,oare,orul degețe/l,le,lul cocoșe/l,i,lul,ii motăne/l,i,lul,ii dovlece/l,i,lul,ii clopoțe/l,i,lul,ii nuf/ăr,eri,ărul,erii g/eamăn,emeni,eamănul,emenii
pinten/,i,ul,ii piepten/e,i,ele,ii creator/,i balans/oar,oare,oarul but/on,oane,onul,oanele but/oi,oaie,oiul,oaiele cart/on,oane,onul,oanele castr/on,oane,onul,oanele lampi/on,oane,onul,oanele
obl/on,oane,onul,oanele mos/or,oare,orul semaf/or,oare,orul tromb/on,oane,onul gun/oi,oaie,oiul,oaiele ulci/or,oare,orul,oarele dormit/or,oare,orul sal/on,oane,onul,oanele bast/on,oane,onul,oanele
biber/on,oane,onul cupt/or,oare,orul,oarele microf/on,oane,onul foiș/or,oare,orul teles/cop,coape,copul țip/ăt,ete,ătul,etele râs/,ete,ul,etele taxi/,uri,ul trofe/u,e,ul,ele tras/eu,ee,eul bret/ea,ele,eaua,elele
brâu/,l puț/,uri bostăn/el,ei scaie/te,ți,tele,ții mestec/ăn,eni,ănul,enii piersic/,i,ul,ii gărgăriț/ă,e,a parașut/ă,e,a,ele arbu/st,ști,stul,știi ch/em,emi,eamă,emăm,emați,eme,emat,ema
îmbr/ac,aci,acă,ăcăm,ăcați,ace,ăcat,ăca dezbr/ac,aci,acă,ăcăm,ăcat,ăca ag/ăț,ăți,ață,ățăm,ățați,ațe,ățat,ăța ap/ăs,eși,asă,ăsăm,ăsați,ese,ăsat,ăsa l/eg,egi,eagă,egăm,egați,ege,egat,ega
r/og,ogi,oagă,ugăm,ugați,oage,ugat,uga t/orn,orni,oarnă,urnăm,urnați,oarne,urnat,urna sc/ot,oți,oate,oatem,oateți,oată,os b/ag,agi,agă,ăgăm,ăgați,age,ăgat,ăga înt/orc,orci,oarce,oarcem,oarceți,oarcă,ors
răm/ân,âi,âne,ânem,âneți,ână,as cr/ed,ezi,ede,edem,edeți,eadă,ezut v/ând,inzi,inde,indem,indeți,ândă,ândut sc/ad,azi,ade,ădem,ădeți,adă,ăzut șt/erg,ergi,erge,ergem,ergeți,eargă,ers
pi/erd,erzi,erde,erdem,erdeți,ardă,erdut miș/c,ti,că,căm,cați,te,cat,ca at/ing,ingi,inge,ingem,ingeți,ingă,ins c/alc,alci,alcă,ălcăm,ălcați,alce,ălcat,ălca l/as,ași,asă,ăsăm,ăsați,ase,ăsat,ăsa
l/atru,atri,atră,ătrăm,ătrați,atre,ătrat,ătra mângâ/i,ie,iem,iați,iat,ia mul/g,gi,ge,gem,geți,gă,s ofer/,i,ă,im,iți,e,it sc/ap,api,apă,ăpăm,ăpați,ape,ăpat,ăpa
s/eamăn,emeni,eamănă,emănăm,emănați,emene,emănat,emăna t/ac,aci,ace,ăcem,ăceți,acă,ăcut tropă/i,ie,im,it ronță/i,ie,im,it us/uc,uci,ucă,căm,cați,uce,cat,ca împ/art,arți,arte,ărțim,ărțiți,artă,ărțit,ărți
înc/erc,erci,earcă,ercăm,ercați,erce,ercat,erca înțel/eg,egi,ege,egem,egeți,eagă,es îngh/eț,eți,eață,ețăm,ețați,ețe,ețat,eța înghi/t,ți,te,țim,țiți,tă,țit legen/i,e legăn/ăm,ați,at,a
petr/ec,eci,ece,ecem,eceți,eacă,ecut promi/t,ți,te,tem,teți,tă,s trimi/t,ți,te,tem,teți,tă,s sc/ald,alzi,aldă,ăldăm,ăldați,alde,ăldat,ălda t/orc,orci,oarce,oarcem,oarceți,oarcă,ors
v/ărs,erși,arsă,ărsăm,ărsați,erse,ărsat,ărsa cur/g,gi,ge,gem,geți,gă,s cur/ăț,eți,ăță,ățăm,ățați,ețe,ățat,ăța descop/ăr,eri,eră,erim,eriți,ere,erit,eri dezl/eg,egi,eagă,egăm,egați,ege,egat,ega
dev/in,ii,ine,enim,eniți,ină,enit condu/c,ci,ce,cem,ceți,că,s adorm/,i,im,iți,it adoarm/e,ă învârt/e,im,it înceapă încarc/,ă încărc/at,a încheiat despic/,ă,at,a presar/,ă presăr/at,a clatin/,i,ă clătin/at,a
rec/unosc,unoaște cun/osc,oști,oaște,oaștem,oască,oscut flămân/d,dă,zi,de comod/,ă,e comozi aspr/u,ă,i,e cr/eț,eață,eți,ețe fierbin/te,ți frag/ed,edă,ezi,ede glum/eț,eață,eți,ețe hazli/u,e,i îngu/st,stă,ști,ste
limpe/de,zi mode/st,stă,ști,ste net/ed,edă,ezi,ede timi/d,dă,zi,de um/ed,edă,ezi,ede vicl/ean,eană,eni,ene vio/i,aie zglobi/u,e,i drag/,ă,i,ul,a dragii tr/eaz,ează,eji,eze portocali/u,e,i
înțel/ept,eaptă,epți,epte răi cenuși/u,e,i arămi/u,e,i argint/,ul ciuda/t,tă,ți,te deosebi/t,tă,ți,te apropia/t,tă,ți,te geamăn/,ă ap/ăr,eri,ără,ărăm,ărați,ere,ărat,ăra
par/chez,chezi,chează,căm,cați,cheze,cat,ca sfătu/iesc,iești,iește,im,it,i caleașcă culm/e,i,ea,ile cofet/ar,ari,arul papetări/e,a mușama măsur/ă,i,a,ile măs/or,ori,oară,ore măsur/ăm,at zdrob/esc,ește,it,i
M verișor bursuc cangur crocodil pescăruș bebeluș copilaș puișor rinocer vrăjitor medic pescar șofer poștaș dansator cântăreț călăreț profesor învățător școlar amic bondar bocanc butuc cățeluș cercetaș chelner
cioban clovn coleg croitor curier dinozaur explorator fazan fierar frizer gâscan greieraș homar inginer jder lăutar meșter mistreț morar mugur musafir negustor norișor ogar olar omuleț păstor raton spiriduș
strămoș șoim taur trântor țap zidar zugrav brăduț căprior căpitan cocostârc frățior gogoșar mărăcin salcâm solz pantofior purceluș fluturaș cărăbuș viermișor măgăruș bostan stâlp strop țurțur condur scafandru/
măceș
N geam hol tron lan corn pământ anotimp salam timp anunț bal cearșaf cioc ciob club chip cod coif colț concurs contur desert dig disc duș fel fum gest glas golf han hotel miros mod moft nivel plan parfum pled
praf prânz prag rând rol schimb sfat sfert șal șanț șorț trib țarc vârf vers zar rest truc circ gol port record roi ruj scop sos strat ulei vârtej bol trombon/ poem/ stop galop tril
R cablu cuplu ecou lucru maiou meniu titlu
E tavan elicopter submarin colier ibric capac minut aparat bagaj banchet buchet cadran calorifer canal carnet cartier ceainic chenar compas concert creier element etaj experiment garaj grătar guler hamac magazin
mâner medicament mesaj metal model moment monument motiv obiect ocean ochean orar ornament paner peisaj personaj portret program punct radar rezultat spectacol suflet vehicul volan ziar burlan bulevard document
hohot aisberg vis regat arbust/
F prieten verișoar nepoat doamn vecin palm mandarin chifl cămil râm patin nav șin fund sandal jachet glum form cup vorb șoapt vacanț echip secund crenguț cratiț broscuț ursoaic albinuț aluniț bar bil biluț bobiț
bonet buburuz bucl caban caset cataram căpriț clanț clap clip coloan coroniț cifr cutiuț crem crizantem curs dantel eșarf felin frân frunzuliț gam gazd gâz ghear ghirland gladiol glezn grădiniț grebl grot grup
guriț harp hor insect inimioar jungl lam larv lăcust legend legum lentil leoaic limonad linguriț list luminiț lupoaic mașinuț mierl mimoz mobil moned mors movil moviliț notiț oliț omlet oper orchestr parol
pelerin periuț perl pies pisicuț poșet problem raz rețet rochiț rut scen schiț sfer spum stafid sticluț strof surpriz șopârl tartin tromp țigl țint und valiz vest vil virgul viteză/ vizit fiic colin conopid
garderob vâsl mochet veioz bavet dud lubeniț marmelad ciocolat franzel piscin
G munc regul mămălig dung fabric figur frag furc glug grij lunc mânec minciun murătur opinc panglic roc scândur scorbur trăsur urzic vizuin căldur legătur învățătur săritur crăpătur zgârietur/ă,i,a friptur
I poez propoziț excurs medal comed melod mol staț soner păpăd meser băcăn farmac brutăr cofetăr florăr mag coliv gălăg herghel istor ghiduș copilăr fâș frângh bater călător fotograf simfon veselie/ mirodenie/
pajiște/
VA tremur amestec alunec anunț rezolv scutur sun schimb stric fluier flutur prefer mătur țip supăr/ încânt/
VT strănu reci repe
VZ explor urm colect mim
VS șopt plăt munc întâln înflor lips luc obos păț porn potriv străluc un zăr dor folos greș lov călător însoț răsuc risip roș rost/
VI pescu
A scump ieftin sigur calm clar enorm fin gingaș grav grăsuț grozav imens jucăuș lacom lin magic micuț nostim obraznic oval rar special drăguț comic veșnic
T len tăcu ascuți adevăra adul amuzan aten corec delica diferi elegan fermeca minuna ocupa perfec plăcu rătăci zăpăci zburli întuneca îngheța înflori dunga păta inteligen uimi însori iubi potrivi
O fric curi delici inim lipici luci lumin misteri moftur noroc politic prieten puf răcor voi blăn ceț frunz lăpt noroi nor pietr stânc zgomot spum nisip drăgăst
M pom lup corb cerb porc melc papagal pinguin delfin cocoș morcov copac stejar nuc prieten vecin elev bunic pitic uriaș cavaler doctor bucătar pompier fermier pictor covrig cartof pantof rechin țânțar păianjen
greier nor fulg vultur crab rac cuc trandafir crin mac plop fag arțar ciorap prinț balaur dragon moș an ban sac struț cocor ursuleț iepuraș căluț castor hamster cozonac stup colac cireș prun măslin
brutar marinar grădinar actor scriitor sportiv călător campion jucător țăran cosmonaut/,ul motan cârlionț ghiocel/,ul nap cuișor/,i crap/,i,ul,ii bujor ied/,ul umăr/,ul curcan gândac pelican iepuri/,i
arici/,ul,i tei/,ul,i pui/,ul,i ardei/,ul,i licurici/,ul,i pisoi/,ul,i unchi/,ul,i ochi/,ul,i tigr/u,i,ul,ii le/u,i,ul,ii mie/l,i,lul,ii iezi/,i mânz/,ul mânji/,i ca/l,i,lul,ii ur/s,și,sul,șii câin/e,i,ele,ii bo/u,i,ul,ii
porumbe/l,i,lul,ii căț/el,ei,elul,eii miț/ă,e,a,ele iepur/e,i,ele,ii șoarec/e,i,ele,ii peșt/e,i,ele,ii flutur/e,i,ele,ii bra/d,zi,dul,zii strugur/e,i,ele,ii pepen/e,i,ele,ii nastur/e,i,ele,ii pa/s,și,sul,șii
elefan/t,ți,tul,ții pantaloni/,i fra/te,ți,tele,ții băia/t,tul băie/ți,ții ta/tă,ți,ta,ții re/ge,gi,gele,gii pira/t,ți,tul,ții robo/t,ți,tul,ții zme/u,i,ul,ii,ie,iele pilo/t,ți,tul,ții pere/te,ți,tele,ții mun/te,ți,tele,ții
din/te,ți,tele,ții om/,ul oameni/,i copi/l,i,lul,ii genunchi/,ul,i umeri/,i părin/te,ți,tele,ții nepo/t,ți,tul,ții poe/t,ți,tul,ții arti/st,ști,stul,știi turi/st,ști,stul,știi domn/,i,ul,ii vițe/l,i,lul,ii purce/l,i,lul,ii gușter/,i
N drum gard lac câmp cort pat pod tort foc nas gât loc lanț parc bloc vânt joc lift raft tren turn val vis zid somn plic ceas ceai ham sirop deal gem suc bec cub nod fus mal steag ștrand șnur târg tub tur salt set
sport stol trup iaz iaurt dar dans gând gust grup cuib dulap dop corp săpun arc coș pix glob grajd lucru/,l tunel/,ul,uri,urile halat/,ul,e,ele lup/ă,e,a,ele ghivec/i,iul,e,ele vânt gând râs/,ul,ete zbor șir șort gong/,ul,uri,urile
hanorac/,ul,e,ele chec cotlon/,ul meci/,ul,uri,urile troleu/ noroc/,ul zahăr/,ul unt/,ul fum/,ul lapte/,le orez/,ul grâu/,l porumb/,ul usturoi/,ul nisip/,ul,uri cer/,ul,uri fân/,ul aer/,ul lemn/,ul,e,ele
R râu tricou stilou cadou birou metrou panou tablou
E caiet cuțit clopot castel scaun pulover fular pătrat desen cântec animal autobuz pian fluier deget spital oraș sat ghiozdan pahar borcan vas ac act hambar bilet costum ecran robinet ciocan penar manual braț zgomot colind
felinar zâmbet sunet secret coteț lacăt sertar pachet leagăn tobogan titirez inel semn tunet fulger fruct muzeu/,l teatru/,l ghem spic burete/,le bureți/,i cerc/,uri,ul,urile coridor/,ul aliment instrument prânz/,ul,uri măr/,ul mere/,le
cov/or,oare,orul,oarele crei/on,oane,onul,oanele pici/or,oare,orul,oarele vap/or,oare,orul,oarele tract/or,oare,orul,oarele avi/on,oane,onul,oanele bal/on,oane,onul,oanele cami/on,oane,onul,oanele vag/on,oane,onul,oanele
izv/or,oare,orul,oarele palt/on,oane,onul,oanele telef/on,oane,onul,oanele ogor/,ul ogoare/,le stadi/on,oane,onul,oanele pros/op,oape,opul,oapele o/s,ase,sul,asele c/orn,oarne,ornul,oarnele cap/,ete,ul,etele cuv/ânt,inte,ântul,intele ou/,ă,l,ăle
cui/,e,ul,ele triunghi/,uri,ul,urile obraz/,ul obraji/,i cufăr/,ul cufere/,le mot/or,oare,orul,oarele bob/,ul boabe/,le tramvai/,e,ul,ele televizor/,ul autocar/,e,ul,ele fier/,ul fir/,e,ul,ele jurnal joi/ ajutor/,ul câștig/,ul,uri,urile
F cas mas oal albin raț capr balen maimuț girafă/ giraf zebr libelul veveriț bufniț prun alun castan banan portocal căpșun mur afin vișin cais salat sup ciorb plăcint turt clătit bomboan ciocolat/ă,a înghețat vaz sob furculiț sticl
gum tabl cret pensul rigl liter clas tem pauz biciclet trotinet rachet planet tob chitar trompet not umbr plaj insul frunz narcis zambil margaret petal mam regin prințes zân coroan baghet lab/ă,e,ele hain fust bluz șoset cizm umbrel toamn ferm căruț
pern camer plas undiț țestoas plant ghind aț bul ap ram pagin/ă,i,a,ile rim steluț fetiț căsuț pălărioar/ă,a bărcuț/ă,e,a,ele rândunic/ă,a rândunele/,le siren cascad galerie/ stânc/ă,i,a,ile ferestr/uică,uica
barier vitrin pist/ă,e,a,ele carot carapac/e,ea bărbuț carameluță/ hart/ă,a hărți/,le tren/uț,uțul mes/e,ele roab trus lecți/e,i,a,ile lanternă/ lantern cârp roi/,ul viță/ codiț fundiț picătur/ă,i,a,ile
G pisic furnic vac foc nuc piersic prăjitur uș lingur păpuș mașin lun lumin peșter potec ramur rădăcin ciuperc mătuș gur limb inim arip căciul mănuș grădin fântân pătur găin curc scoic lacrim bunic omletă/ mătur foarfec inimioar/ă,a
aventur/ă,i,a,ile întrecer/e,i,ea,ile pietricic/ă,a bucur/ie,ii,ia,iile
I per farfur cut hârt familie/ famil jucăr pălăr roș rochie/ roch fel fun bucătăr prăvăl librăr cop corabie/ prieten câmp
gâs/că,ca,te,tele broas/că,ca broaște/,le b/arză,erze,arza,erzele leb/ădă,ede,ăda,edele mus/că,ca muște/,le omi/dă,zi,da,zile pas/ăre,ărea păsări/,le vulp/e,i,ea,ile vrab/ie,ia vrăbii/,le p/ară,ere,ara,erele lămâ/ie,i,ia,ile
cire/ș cireaș/ă,a cireșe/,le cea/pă,pa cepe/,le v/arză,erze,arza,erzele gogoaș/ă,a gogoși/,le sc/ară,ări,ara,ările perde/a,le,aua,lele oglin/dă,zi,da,zile c/adă,ăzi,ada,ăzile c/ană,ăni,ana,ănile tiga/ie,ia tigăi/,le găle/ată,ata,ți,țile
che/ie,i,ia,ile lop/ată,ata,eți,ețile car/te,tea cărți/,le fo/aie,i,aia,ile culo/are,ri,area,rile pove/ste,stea,ști,știle șco/ală,li,ala,lile b/ancă,ănci,anca,ăncile ming/e,i,ea,ile ro/ată,ți,ata,țile b/arcă,ărci,arca,ărcile
s/anie,ania,ănii,ăniile vio/ară,ri,ara,rile stea/,ua stele/,le plo/aie,i,aia,ile pădur/e,i,ea,ile pi/atră,etre,atra,etrele cre/angă,ngi,anga,ngile flo/are,ri,area,rile lale/a,le,aua,lele sămânț/ă,a semințe/,le f/ată,ete,ata,etele
s/oră,urori,ora,urorile urech/e,i,ea,ile mâ/nă,na mâini/,le bur/tă,ta,ți,țile t/alpă,ălpi,alpa,ălpile b/arbă,ărbi,arba,ărbile co/adă,zi,ada,zile cămaș/ă,a cămăși/,le ge/acă,ci,aca,cile ș/apcă,epci,apca,epcile ghe/ată,te,ata,tele
cure/a,le,aua,lele noap/te,tea nopți/,le zi/,le,ua,lele se/ară,ri,ara,rile i/arnă,erni,arna,ernile v/ară,eri,ara,erile primăv/ară,ara,eri cur/te,tea,ți,țile str/adă,ăzi,ada,ăzile po/artă,rți,arta,rțile mo/ară,ri,ara,rile
g/ară,ări,ara,ările l/adă,ăzi,ada,ăzile lumân/are,ări,area,ările l/ampă,ămpi,ampa,ămpile pode/a,le,aua,lele fere/astră,stre,astra,strele c/ască,ăști,asca,ăștile pâin/e,i,ea,ile lân/ă,a zăp/adă,ada,ezi clădir/e,i,ea,ile
m/are,ări,area,ările va/le,lea văi/,le sar/e,ea mier/e,ea carn/e,ea brânz/ă,a făin/ă,a caf/ea,ele,eaua,elele felin/ă smântân/ă,a mazăr/e,ea fasol/e,ea iarb/ă,a ierburi/ ceaț/ă,a gheaț/ă,a rou/ă,a soare/,le statu/ie,i,ia,ile câmpi/e,i,a
jum/ătate dimine/ață,ața,ți săptămân/ă,a,i jumăt/ăți ur/mă,me,ma,mele or/ă,e,a,ele nou/ă plimb/are,area,ări mânc/are,area,ăruri cânt/are înt/âmplare muzic/ă,a nin/soare,sori,soarea
A alb galben mic/,ă,i bun plin slab amar murdar gol/ vesel harnic leneș sărac bolnav bătrân strâmb darnic singur puternic/,ă,i,e drăgălaș simplu/ isteț/ țepos/ gustos/ blondă/ blond/ gălbui/ albăstrui/ străin/,ă,i,e senin puțin viclean/ voinic/,ă,i,e
T înal scur la săra cura urâ  usca ferici supăra obosi pătra colora speria mira aluneca/ cinsti liniști grăbi deosebi/ cop/t,ți,tul
O frum curaj bucur sănăt gust somnor călduros/ friguros/ prietenos/
= neagră negri negre negru roșu roșie roșii verde verzi albastru albastră albaștri albastre maro nou nouă noi vechi veche scund scundă scunzi scunde lung lungă lungi gras grasă grași grase greu grea grei grele ușor ușoară ușori ușoare
cald caldă calzi calde rece reci dulce dulci acru acră acri acre moale moi tare tari goală goi goale tristă triști triste trist cuminte cuminți iute iuți încet înceată înceți încete rapid rapidă rapizi rapide blând blândă blânzi blânde
deștept deșteaptă deștepți deștepte bogat bogată bogați bogate rotund rotundă rotunzi rotunde proaspăt proaspătă proaspeți proaspete ud udă uzi ude coaptă coapte crud crudă cruzi crude isteț isteață isteți istețe
mândru mândră mândri mândre tânăr tânără tineri tinere sătul sătulă sătui sătule larg largă largi drept dreaptă drepți drepte adânc adâncă adânci gros groasă groși groase subțire subțiri auriu aurie aurii argintiu argintie argintii
mari simplu simplă simpli simple întreg întreagă întregi viu vie vii alt altă alți alte tot toată toți toate prim prima primul primii unu una unul multă mulți multe
VA adun strig urc culc ridic gâdil pup arunc repar bucur termin explic coafă/ mir apuc/,i,ă,ăm,ați,e,at,a sper murmur/,i,ă,ăm,ați,e,at,a scutur/,i,ă,ăm,ați,at,a separ adăug/ urmăr/
VT cân ascul aju săru mu ui salu cau/t,ți,tă,te cău/tăm,tați,tat,ta imi tres/ arăta/ ară/t,ți,tăm,tați,tat,ta ara/tă,te în/ot,oți,oată,oate înot/a,at,ăm,ați gu/st,ști,stă,stăm,stați,ste,stat,sta aștep/t,ți,tăm,tați,te,tat,ta așteap/tă
VZ desen lucr dans pict color not vis păstr salv form plant lumin vizit pedal balans decor patin aranj invent telefon jongl galop 
VS cit vorb povest iub prim gând glum găs hrăn lip mulțum opr păz clăd clip găt grăb îngrij ocol odihn plut pregăt priv sfârș top trez zâmb învârt/,im,iți,it,i învelesc/ învel împlet mirosi/ ghic păș coborî/ ghici/
bucurăm/ rostogol urmăr înverz  stropi/ strop rot păcăl foșn cirip/esc,i,ește,it topăi/ sosesc/ sos chicot ascuți/ curăț/,ă,at,a,ăm cureți/
VI dăru locu constru tră
= plimb/,i,ă,ăm,ați,e,at,a latră/ sp/ăl,eli,ală,ălăm,ălați,ele,ălat,ăla num/ăr,eri,ără,ărăm,ărați,ere,ărat,ăra plec/,i,ăm,ați,e,at,a pleacă aplec/,i,ăm,at,a apleacă aler/g,gi,găm,gați,ge,gat,ga aleargă sar/,i,e,ă săr/im,iți,it,i zbo/r,ri,ară,are zbur/ăm,ați,at,a
jo/c,ci,acă,ace juc/ăm,ați,at,a mușc/,ă,ăm,ați,at,a muști muște usuc/,i,ă,e car/,i,ă,e căr/ăm,ați,at,a sap/,i,ă,e săp/ăm,ați,at,a u/d,zi,dă,dăm,dați,de,dat,da ta/i,ie tăi/em,ați,at,a înv/ăț,eți,ață,ețe învăț/ăm,ați,at,a
cump/ăr,eri,ără,ărăm,ărați,ere,ărat,ăra intr/u,i,ă,ăm,ați,e,at,a sufl/u,i,ă,ăm,ați,e,at,a afl/u,i,ă,ăm,ați,e,at,a umbl/u,i,ă,ăm,ați,e,at,a așez/,i,ăm,ați,e,at,a așază legăn/,at,a leagănă legene
merg/,i,e,em,eți meargă mers fug/,i,e,im,iți,ă,it vi/n,i,ne,nă ven/im,iți,it,i dorm/,i,im,iți,it doarm/e,ă văd ve/zi,de,dem,deți,dea vadă văzut au/d,zi,de,zim,ziți,dă,zit râ/d,zi,de,dem,deți,dă plâng/,i,e,em,eți,ă plâns
scri/u,i,e,em,eți,s fa/c,ci,ce,cem,ceți,că făcut pu/n,i,ne,nem,neți,nă,s ți/n,i,ne,nem,neți,nă ținut co/s,și,ase,asem,aseți,asă cusut co/c,ci,ace,acem,aceți,acă ca/d,zi,de,dă căd/em,eți,ea căzut cobo/r,ri,ară,are cobor/âm,âți,ât,î
be/au,i,a,m,ți băut da/u,i,,ți,t dă dăm dea ia/u,,să iei luăm lua/ți,t, sta/u,i,,ți,t stă stăm mănânc/,i,ă,e mânc/ăm,ați,at,a spu/n,i,ne,nem,neți,nă,s zi/c,ci,ce,cem,ceți,că,s ști/u,i,e,m,ți,ut vre/au,i,a,m,ți vrut po/t,ți,ate put/em,eți,ut,ea
am ai are ave/m,ți,a aibă avut sunt/,em,eți ești este fie fost fi eram erai era erau deschi/d,zi,de,dem,deți,dă,s închi/d,zi,de,dem,deți,dă,s aprin/d,zi,de,dem,deți,dă,s stin/g,gi,ge,gem,geți,gă,s prin/d,zi,de,dem,deți,dă,s
tra/g,gi,ge,gem,geți,gă,s împin/g,gi,ge,gem,geți,gă,s adu/c,ci,ce,cem,ceți,că,s du/c,ci,ce,cem,ceți,că,s cre/sc,ști,ște,ștem,ască,scut cunosc cunoaște ninge plouă nins plouat ie/s,și,se,șim,șiți,șit iasă
sim/t,ți,te,țim,țiți,tă,țit spar/g,gi,ge,gem,gă,t rup/,i,e,em,eți,ă,t ba/t,ți,te,tem,teți,tă bătut fier/b,bi,be,bem,t umpl/u,i,e,em,eți,ut ascun/d,zi,de,dem,deți,dă,s răspun/d,zi,de,dem,dă,s ajung/,i,e,em,eți,ă ajuns
strâng/,i,e,em,eți,ă strâns alegi aleg alege alegem alegeți ales culeg culegi culege culegem culegeți cules înțeleg înțelegi înțelege înțeles întreb/,i,ăm,ați,e,at,a întreabă joace încep/,i,e,em,eți început încape încap
miros/,i,im,it,i miroase sforăi/,e,t țopăi/,e,t,m topăi/e latră lătrat miaună miorlăi/e,t mugește behăie cârâie vâslesc vâslește vâsli desfac desface desfăcut găsit pierd pierde pierdut întind întinde întins ating atinge atins
bea bem mănâncă doarme sună bagă bag scoate scot scos pornește porni pornit oprit culcat trezit zboară mișc mișcă mișcat pictat atârnă picură clipi curge curg spală speli taie lustruit ferit încălță încălțat îmbracă îmbrăcat dezbracă
ajunge caut găsesc iubesc mingi mașini familie părinți câini copaci
`;

/** The animals, for the crate where they count twice. */
export const ANIMALS = `
cal cai câine câini pisică pisici pisoi motan porc porci purcel vacă vaci bou boi vițel găină găini cocoș pui rață rațe gâscă gâște capră capre ied iezi oaie oi miel miei berbec urs urși ursuleț vulpe vulpi lup lupi leu lei tigru zebră
bufniță cuc cuci corb barză berze vrabie broască broaște pește pești crap știucă rac raci melc melci crab râmă albină albine furnică fluture gândac țânțar omidă greier arici iepure iepuri șoarece veveriță castor cerb căprioară elefant
maimuță girafă cămilă panda pinguin focă foci balenă delfin rechin șarpe șerpi papagal lebădă măgar ponei muscă muște viespe cârtiță bizon ren vidră pelican struț curcan
`;
