import type { Classes } from './forms';

/**
 * The English words the game knows, written by hand for it: what a child of four to ten hears at home, in the yard and
 * in stories. Small letters, one space between. The first list is what the friends point at and what the endless crate
 * is laid with; the second holds good words that are only taken when a child finds them.
 */
export const COMMON = `
ant ape bat bear bee bird bug bull calf camel cat chick cow crab cub deer dog dove duck eagle eel elk emu fish flea fly foal fox frog goat goose hare hen horse kitten lamb lion lizard mole monkey moose moth mouse mule newt otter owl panda parrot penguin pig pony puppy rabbit ram rat robin seal shark sheep shrimp skunk sloth slug snail snake spider squid swan tiger toad turkey turtle wasp whale wolf worm zebra koala giraffe hippo puffin badger beaver beetle
apple bacon banana bean beans beet berry bread bun butter cake candy carrot cheese cherry chips cocoa cookie corn cream egg eggs fig flour food fruit grape grapes gravy ham honey jam jelly juice kiwi lemon lime lunch mango meat melon milk mint muffin nut nuts oats olive onion orange pasta pea peach peanut pear peas pepper pie pizza plum potato rice salad salt sauce snack soup stew sugar syrup tea toast tomato water yogurt
arm back beard belly bone cheek chin ear elbow eye face feet finger foot hair hand head heart heel hip knee leg lip lips mouth nail neck nose palm shin skin thumb toe toes tooth teeth tummy wrist
bag basket bath bed bell bench blanket book boot boots bottle bowl box broom brush bucket button candle card carpet chair clock cloth coat comb cot couch cup curtain cushion desk dish door dress drum fan flag floor fork frame gate glass glove hat hook house jacket jar jug key ladder lamp lid lock map mat mirror mug nest net oven pan paper pen pencil pillow pin plate pocket pot purse ring roof room rope rug ruler sack scarf scissors shelf shirt shoe shoes sink skirt soap sock socks sofa spoon stairs stool table tap tent tile towel toy toys tray tub vase wall watch window zip
ball balloon bike block blocks boat bus cab car cart crane doll dice game kite marble mask paint piano plane puppet puzzle robot rocket ship skate sled slide swing taxi top track tractor train truck van wagon wheel violin flute guitar trumpet whistle song music
air beach bush cave cliff cloud dawn day desert earth fern field fire flower fog forest frost garden grass hail hill hole ice island jungle lake land leaf leaves log moon moss mountain mud night ocean park path petal planet plant pond pool puddle rain rainbow river road rock root rose sand sea seed shell sky smoke snow soil star stars stem stone stones storm stream summer sun sunny thunder tree trees tulip twig valley vine wave waves weed wind winter wood spring autumn acorn daisy
aunt baby boy brother chef child cousin dad doctor driver elf fairy farmer father friend giant girl king knight man mother mum nurse painter pirate prince queen sailor sister teacher uncle vet wizard castle crown dragon magic treasure
big blue bold brave bright brown calm clean clever cold cool cute dark deep dry fast fat flat full funny glad gold good gray green happy hard heavy high hot huge kind large late lazy light little long loud neat new nice old pink plain proud purple quick quiet red rich round sad safe shiny short shy silly silver slow small smart soft sour strong sweet tall thick thin tidy tiny warm wet white wide wild wise yellow young
add ask bake bend bite blow bounce bring build buy call carry catch chase clap climb come cook count cry cut dance dig draw dream drink drive drop eat fall feed feel find float fold give go grow help hide hold hop hug hum jog jump kick kiss knit laugh learn leap lift like listen look love make mix move nap open pack pick play point pour pull push race read rest ride roll run sail say see sew share shout sing sit skip sleep smell smile sneeze sniff spin splash stand stir stop sweep swim take talk taste tell think throw tie touch turn wait walk wash wear whisper wink wish write yawn
one two three four five six seven eight nine ten zero half
farm barn hay town city school shop zoo bridge tower street class home yard well mill
up down to in on off out under over here there yes no now then when who what why how
`;

export const ALSO = `
age ages ago ahead aid ail aim alarm alike alive alley almond alone along also always am amaze amber an and angle ankle annoy answer ants any apart apron arch are area arrow art as asleep at ate atlas attic avenue awake award aware away awful axle
bald band bands bang bank banks bar bare bark barks base bases basic baths bay be bead beads beak beaks beam beams beat beats beds been beep beg began begin below belt belts bends beside best bet between beyond bib bill bin birth birthday bit bits blast blink bloom blot blueberry blur boats body bog bogs boil bonnet boost booth born boss both bought bow bowls boxes brain branch brand brass breakfast breeze brew brick bricks bride brief broad broccoli brook bubble bud buds buggy bugs bulb bump bunch bunk bunny burn burst busy but butterfly buzz by
cabin cage cakes camp can canal cane cap cape caper caps care cares carol cars case cast cats cattle cedar cellar cent cents cereal chain chalk champ change charm chart chat cheer cheerful chess chest chew chime chirp choice choose chop church circle circus clash clasp claw claws clay clip clover clown club clue clues coach coal coast coats cob cobweb cocoon cod code cog coin coins collar color colour colt comet comic cone cones copy coral core corner cost cots cottage cotton cough cove cover cows cozy crack cradle craft crash crawl crayon crew crib cricket crisp croak crocodile crop crops cross crow crowd cruise crumb crumble crunch crust cube cubes cubs cuddle cupboard cups cure curl curly curve cycle
dab daddy dairy dam damp dare dart dash date dates daughter deal dear deck deed delight den dent design detail dew dial diamond diary did dim dime dinner dinosaur dip dirt dirty disc ditch dive diver do does dogs dolphin domino done donkey doors dot dots dough downhill dozen dragonfly drain drake drape drawer dresses drift drill drip drums duckling ducks dug dull dune dunes dusk dust duty dwarf
each eager early earn earring ears easel east easy eaten echo edge edges eggshell eighty elephant eleven elm else empty end ends engine enjoy enough enter entry equal eraser even evening ever every exit explore extra eyebrow eyes
fact fade fair falls fans far farms fear feast feather fed fell felt fence few figs file fill film fin fine fins firm first fist fit fix fizz fizzy flap flash flight flip flock flow foam for form fort found free fresh fries from fry fun fur
gap gas gave gem gems gently get gift gifts glade glow glue gnome goal goats got grab gran grand grandma grandpa grew grey grin grip ground group grown guess gull gum
had hall halo handle hang harp has haste hatch hats have he heap hear heard heat hedgehog hello helmet helper her herb herd herds hero heron hers hid hike hiker hills him his hit hive hives hog hogs holes honk hood hoof hoop hoot hope horn horns hose host hour hush hut huts
icicle ill inch ink insect into iron is it itch item its
jab jaw jet jigsaw job join joke jolly joy judge juicy june
keep kept ketchup kettle kid kids kit kits knot know
lab lace lad lady ladybird laid lame lane lap last lawn lay lead lean leash least leave led left lend lent lentil less lesson let letter level lick lie line lines lint list lit live load loaf lobe loft logs lone looks loop lose lost lot lots low luck lucky lump lung
made maid mail main male mall mane many maple march mash mate mates mats may maze me meadow meal mean meats meet melt men mend meow mess met mice mile miles milky mind mine minus miss mist mitt mitten mittens moat mob model mom moo mood mop more morning most mow much mushroom must my
name names naps near need nests nets next nib nod noise none noon nor north not note notes
oak oaks oar oars oat obey odd of oh oil okay once only opal opt or our ours oval owls own owner ox oxen
pace pad page pages paid pail pails pain pair pal palace pale pals pancake pane panel pans pant pants paste pat patch pats paw paws pay peak pearl peel peg pegs pelt pens pet petals pets phone photo picnic piece pier pigs pile pine pineapple pines pint pipe pit pits place plait plan planes planets plans planted plants plates plea pleat plot plow plug plums plus poem poet polar pole poles polish polite pop porch pore porridge port pose post pots pouch present press pretty price prize puff pug pumpkin pup pups pure pyjamas
quack quilt quite quiz
rag rail rails raincoat rake ran rang rare rate rats raw ray rays reach ready real reed reef rely rent rib ribbon rides right rim rings rip ripe rise roar roast robe rod rode role rot rota row rows rub rude rules rung runs rush rust
sake sale same sandals sandwich sane sang sap sat saw says scale scar scare scent scone scoop score scrap scrub seat seats seek seem seen self sell send sent set sets shade shake shampoo shape she shed shine shore should show shower shut sick side sight sign silk sip sips site size skies skill slab slam slate sledge sleepy sleet slice slim slip slippers slope smock snag snap snip snore snowflake snowman snug so soak sob some son songs soon sore sort sound south spa space spade spaghetti spare spark speak speed spell spill spine spoke sponge sport spot spots spray spy square squirrel stack staff stage stain stair stale stall stamp start state stay steak steal steam steel steep step steps stick still sting stitch stole stood stops store stork story stove strap straw strawberry string strip stripe stuck sum sunflower sunhat suns supper sure surf swam sweets swept swift swims
tag tags tail tails tale tales tame tan tank tape taps tar target task teach teal team teams tear tears teas tease teen tells tens tenth tents term test text thank that thaw the their them these they thing third this those thread throat throne thump tick ticket tide ties tiles till tilt time timer tin tip tips tire today toffee together told tone tones too took tool tools toothbrush torch tore toss total tough tour trace trade trail trainers tram trap treat trek trick trip trot trunk trust try tube tug tuna tune turns tusk tutor twin twins twist type
ugly umbrella unit upon upset us use used useful usual
vast veil vein very vest view village visit voice vote
wag wags wake wand want ward ware was way ways we weak wed week weep weigh welcome went were west wheat which while whip whisk whole wig will win wing wings wins wipe wire with woke wolves won wonder wool word words wore work world wrap wren
yak yam yarn year yell yet yolk you your yum
zone zoom
`;

/** The endings: nouns with -s and with -es, verbs as "jump", "bake" and "brush", words in -y, and describing words as "tall" and "nice". */
export const CLASSES: Classes = {
  S: ['', 's'], X: ['', 'es'], V: ['', 's', 'ed', 'ing'], E: ['e', 'es', 'ed', 'ing'], C: ['', 'es', 'ed', 'ing'], Y: ['y', 'ies'], T: ['y', 'ies', 'ied', 'ying'], Z: ['', 's', 'ing'], A: ['', 'er', 'est'], R: ['e', 'er', 'est'], I: ['y', 'ier', 'iest'],
};
export const FORMS = `
S ant ape bat bear bee beetle bird bug bull calf/ calves/ camel cat chick cow crab cub duck eagle eel elk/ emu flea frog goat hen horse kitten lamb lion lizard mole monkey moth mule newt otter owl panda parrot penguin pig pony/
rabbit ram rat robin seal shark shrimp skunk sloth slug snail snake spider squid/ swan tiger toad turkey turtle wasp whale worm zebra koala giraffe hippo puffin badger beaver ladybug ladybird hamster gerbil lobster
seagull pelican peacock flamingo cheetah leopard gorilla dolphin walrus/ octopus/ octopuses/ squirrel hedgehog dragonfly/ insect kangaroo dog doe stag piglet duckling gosling cockerel/ rooster chicken
apple banana bean berry/ berries/ bun cake carrot cheese cookie egg fig grape kiwi lemon lime melon muffin nut olive onion orange pea peanut pear pepper pie pizza plum salad sandwich/ snack soup tart tea toast/ waffle pancake
biscuit burger sausage noodle pumpkin cucumber cabbage lettuce crumb cracker doughnut lolly/ lollies/ raisin sprout turnip parsnip pickle nugget omelette crisp loaf/ loaves/
arm bone cheek chin ear elbow eye finger hand head heart heel hip knee leg lip nail neck nose palm shin thumb toe wrist eyebrow freckle
bag basket bath bed bell blanket book boot bottle bowl broom bucket button candle card carpet chair clock coat comb cot curtain cushion desk door drum fan flag floor fork frame gate glove hat hook house jacket jar jug key
ladder lamp lid lock map mat mirror mug nest net oven pan pen pencil pillow pin plate pocket pot purse ring roof room rope rug ruler sack shirt skirt sock sofa spoon stool table tap tent tile towel tray tub vase wall zip
cardigan jumper sweater trouser/ trousers bracelet necklace poster drawer freezer heater kettle saucer teapot teacup picture sticker letter envelope parcel present candle doormat blind bookcase
toy ball balloon bike block boat cab car cart crane doll game kite marble mask piano plane puppet puzzle robot rocket ship skate sled slide swing taxi top tractor train truck van wagon wheel violin flute guitar trumpet song
scooter tricycle ferry/ ferries/ tram tanker lorry/ lorries/ digger dumper helicopter submarine trolley sailboat engine whistle/ whistles/ trampoline/ seesaw sandpit
beach/ beaches/ cave cliff cloud day desert field fire flower forest garden hill hole island jungle lake land leaf/ log moon mountain night ocean park path petal planet plant pond pool puddle river road rock root rose seed shell
star stem stone storm stream tree tulip twig valley vine wave wood acorn sunflower daffodil bluebell mushroom pebble pinecone icicle snowball rainbow raindrop sunbeam thorn meadow stick bush/ bushes/ branch/ branches/
aunt boy brother chef cousin dad doctor driver farmer father friend giant girl king mother mum nurse painter pirate prince queen sailor sister teacher uncle vet wizard castle crown dragon treasure baker builder singer
dancer gardener astronaut/ explorer neighbour/ neighbor grandson princess/ knight dentist postman/ postmen/ farmhand/ pupil player helper swimmer runner rider writer hero/ heroes/ gnome troll mermaid unicorn
barn town school shop zoo bridge tower street home yard well mill/ hospital hotel theatre theater museum airport station harbour/ harbor market bakery/ library/ playground/ farmhouse/ cottage tunnel lighthouse/ castle igloo
second minute hour week month year number word page story/ stories/ line circle triangle square colour color sound smell thing place part side piece pair row corner end inch/ letter lesson pattern joke surprise question/ answer
wing tail beak claw paw feather whisker shadow secret idea dream adventure/ holiday weekend birthday party/ parties/ costume prize medal team coach/ race winner
X box fox bus glass dress brush dish bench couch peach watch lunch wish kiss class match torch witch/ six walrus/ sandwich/ patch
Y lad bab berr cherr bunn pupp pon daisy/ dais fair cit fl jell famil strawberr lil part bell/ lorr teddy/ tedd kitt pupp jell
= mice geese teeth feet children child men women wolves wolf calves leaves knives knife shelves shelf scarf scarves loaves thieves/ elves elf hooves family families ladybugs ladybirds cities fishes sheep deer people person
V add ask bark blink block boil bounce/ bump call chew clean climb cook count crawl discover dream fill float follow garden/ growl help hoot howl hunt jump kick knock land/ laugh learn lick lift listen look melt mix/ moo/ need open
pack paint peel peep pick plant play point pour pull quack rain rest roar roll sail scream shout snow snore/ sort spell squeak stay talk thank tick toast touch/ turn
visit wait walk want warm water whisper wink work yawn yell zoom allow answer brighten/ clap/ clear cough crawl croak chirp cheer draw/ enjoy explain hook invent/ juggle/ load lock mail/ march/ match/ mend munch/ mow
cover crack row sew splash/ sprinkle/ start stroll/ swallow/ tuck tickl/e,es,ed,ing wander wonder fold gallop hammer iron/ jog/ kneel peek polish/ rattl/e,es,ed,ing remember search/ shovel soak stack subtract/ trick
E bak bounc carv/e,es chas danc clos/e,es,ed,ing div hid/e,es,ing hik hop/e,es,ed,ing invit juggl lik liv lov mov nam past/ plac race/ rac rak shar smil sneez snor squeez tast tidy/ tun us wav whistl wip glu arriv giggl nibbl wiggl jingl
cuddl bubbl/e,es,ed,ing sprinkl skat slic stor trac scor behav/e shad/e,es,ed,ing sav car/e,es,ed,ing
C brush catch/,es,ing teach/,es,ing splash wash wish push reach stretch touch search scratch mix fix kiss miss pass dress guess munch crunch rush watch march match polish finish hatch fetch patch pinch buzz relax
T cr dr fr tr carr hurr stud tid cop worr empt
A tall small short long old young cold warm cool dark light/ bright/ deep fast slow/ quick quiet loud/ soft hard high low new neat clean clear green/ kind near rich poor/ smart smooth soon/ strong sweet thick great light sharp slow loud bright
R nic larg wid wis cut brav clos lat saf pal fin/e,er
I happ sunn funn sill bus/y,ier hungr sleep eas heav nois earl angr/y muddy/ dirt fluff wind luck prett ros/y tin tid shin craz/y cloud/y rain/y snow/y frost/y dust/y salt/y sand/y stick/y curl/y furr/y hair/y juic/y tast/y cream/y
= big bigger biggest hot hotter hottest wet wetter wettest fat fatter thin thinner sad sadder red redder good better best bad worse worst many more most little less far farther
hop/,s,ped,ping skip/,s,ped,ping stop/,s,ped,ping clap/,s,ped,ping drop/,s,ped,ping hug/,s,ged,ging jog/,s,ged,ging hum/,s,med,ming nap/,s,ped,ping pat/,s,ted,ting pop/,s,ped,ping run/,s,ning ran sit/,s,ting sat swim/,s,ming swam swum
dig/,s,ging dug cut/,s,ting put/,s,ting get/,s,ting got win/,s,ning won rub/,s,bed,bing plan/,s,ned,ning grin/,s,ned,ning wag/,s,ged,ging tap/,s,ped,ping step/,s,ped,ping trip/,s,ped,ping zip/,s,ped,ping wrap/,s,ped,ping
snap/,s,ped,ping chop/,s,ped,ping mop/,s,ped,ping flip/,s,ped,ping flap/,s,ped,ping sip/,s,ped,ping spot/,s,ted,ting shut/,s,ting let/,s beg/,s,ged,ging bat/,ted,ting fit/,s,ted,ting hit/,s,ting knit/,s,ted,ting pin/,s,ned
bring/,s,ing brought build/,s,ing built buy/,s,ing bought come/,s com/ing came draw/,s,n,ing drew drink/,s,ing drank driv/e,es,ing,en,er drove eat/,s,ing,en ate fall/,s,ing,en fell feed/,s,ing fed feel/,s,ing felt find/,s,ing found
fly/,ing flies flew flown giv/e,es,ing,en gave go/,es,ing gone went grow/,s,ing,n grew hold/,s,ing held keep/,s,ing kept know/,s,n,ing knew leav/e,es,ing left mak/e,es,ing made meet/,s,ing met read/,s,ing,er rid/e,es,ing,den rode ring/,s,ing rang rung
say/,s,ing said see/,s,n,ing saw sell/,s,ing sold send/,s,ing sent shin/e,es,ing shone sing/,s,ing sang sung sleep/,s,ing slept speak/,s,ing spoke spin/,s,ning spun stand/,s,ing stood swing/,s,ing swung tak/e,es,ing,en took tell/,s,ing told
think/,s,ing thought throw/,s,n,ing threw wak/e,es,ing woke wear/,s,ing wore write/,s writ/ing,ten wrote blow/,s,n,ing blew bend/,s,ing bent catch caught teach taught do does did done doing am is are was were be being been has have had having
hid/den los/e,es,ing lost hang/,s,ing hung lay/,s,ing laid lie lies lying pay/,s,ing paid stick/,s,ing stuck sweep/,s,ing swept hear/,s,ing heard bit/e,es,ing,ten shak/e,es,ing shook slid/e,es,ing slid br/eak,eaks,oke,oken freez/e,es,ing froze frozen
ladybug apples moons stars suns eaten playing played jumping
`;

/** The animals, for the crate where they count twice. */
export const ANIMALS = `
ant ants ape bat bats bear bears bee bees bird birds bug bugs bull calf camel cat cats chick cow cows crab cub deer dog dogs doe duck ducks eagle eel elk emu fish flea fly fox frog frogs goat goats goose geese hare hen hens horse kitten lamb lion lions
mole monkey moose moth mouse mice mule newt otter owl owls panda parrot pig pigs pony puppy rabbit ram rat rats robin seal seals shark sheep skunk sloth slug snail snake spider squid stag swan tiger toad toads turkey turtle wasp whale wolf worm zebra
`;
