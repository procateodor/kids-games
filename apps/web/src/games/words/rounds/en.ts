/** The English rounds, level by level (engine/rounds.ts says how they are written; dev/lay.mts lays the crossings). */
export const ROUNDS = `
u1-1
+ top pot12 top21d
u1-2
+ cath cat13 hat31d
u1-3
+ hent net12 hen21d
u1-4
+ sunb sun13 bus11d
+ foxb box12 fox21d
u1-5
+ cowl cow11 owl21d
+ panm map11 pan31d
u1-6
o words 4 14 16
u1-7
+ carst car41d star13
+ bedw web11 bed31d
u1-8
+ antpl pan11d plant11 ant31d tap33
u2-1
+ henst net41d nest13 hen21
u2-2
+ catbo cat13 boat21d bat21
+ dogtp top12 dog21d
u2-3
+ peni pie21d pen13 pin21
u2-4
o low 6 15 8
u2-5
+ beard bear12 ear31d bed12d
+ raint train12 rain31d ant51d
u2-6
+ wolfc owl31d wolf13 cow11d
+ panml map14 lamp31d pan22
u2-7
+ pearb pear31d bear22 ear14
+ rosenh horse11 rose31d nose13
u2-8
+ planet planet13 plant31d pan13d ant61d tap11
u3-1
_ aeou cAt sUn hEn
_ iaou pIg mAp fOx
+ sunet nest13 sun11d
+ chairt chair12 hat31d cat12d
u3-2
_ bcdn Bell Cake Dog
_ aeiu bEd dUck fIsh
+ cakedu duck13 cake41d
+ boatx box21d boat12
u3-3
_ hlmr Horse Moon Leaf Rain
+ beard bear21d bed12 bread14
+ carst cat21d star13 car21
u3-4
_ tsky Tent Sock Key
_ aeiu lEmon shEep tAble
+ nestt net11d tent13 nest11
+ lemoon lemon11 moon31d
u3-5
o low 7 18 10
+ soupt soup13 top41d pot21
u3-6
_ rlnt Tree Lion Nose
_ gkrc froG ducK Cow
+ nestu nest11 nut11d sun31d net33
u3-7
_ aeio snaIl clOck hOuse plAne
+ rainls snail14 rain21d nail12
+ dogfr frog13 dog41d
u3-8
_ aeio hOrse bEar lIon tAble
+ horsen nose13 rose31d horse11 hen11d
u4-1
* planet p 4
* garden g 4
+ soupbn soup13 sun32d bus11d
u4-2
_ chtk Chair Horse Kite
* stream m 4
+ mousen mouse11 sun41d
u4-3
+ lampu map41d lamp13 plum11
* flower o 4
u4-4
o gold 3 16 8
+ ringp ring13 pin22d pig41d
u4-5
* castle c 4
* trains n 5
u4-6
+ shipee sheep13 pie41d ship11
* master s 5
u4-7
* basket b 4
_ ngrs riNg mouSe Goat
+ carbt crab31d bat34 cat52d car12
u4-8
+ applent apple13 plane11d plant11 pan33d
+ tabllef table13 bell41d leaf21d
u5-1
~ rab,bit,car,rot rab-bit10 car-rot11
~ ro,bot,mon,key ro-bot10 mon-key11
~ ap,ple,ta,ble ap-ple10 ta-ble11
+ boatg bat14 goat31d boat22
u5-2
~ flow,er,tow flow-er10 tow-er11
~ rain,bow,sun,flow,er rain-bow10 sun-flow-er11
~ tur,tle,mon,key tur-tle10 mon-key11
+ crabst crab21 cat21d star13
u5-3
~ rock,et,bas,ket,pen,cil rock-et10 bas-ket11 pen-cil12
+ trainl train13 nail41d rain11
+ snailo snail11 lion51d nail21d
u5-4
o long 3 18 16 1
~ tur,tle,ap,ple tur-tle10 ap-ple11
u5-5
~ but,ter,fly,el,e,phant but-ter-fly10 el-e-phant11
~ lad,der,spi,tow,er lad-der10 spi-der11 tow-er12
+ ccloks clock13 sock11d
u5-6
~ ro,bot,trac,tor,car,rot ro-bot10 trac-tor11 car-rot12
* stream s 5
u5-7
~ um,brel,la,bal,loon um-brel-la10 bal-loon11
~ ba,nan,a,ap,ple,mon,key ba-nan-a10 ap-ple11 mon-key12
+ tabllep plate14 ball21d table12
u5-8
~ rab,bit,car,rot,rock,et rab-bit10 car-rot11 rock-et12
~ sun,flow,er,rain,bow,tow,mush,room sun-flow-er10 rain-bow11 tow-er12 mush-room13
u6-1
# animals goatcd goat13 toad31d cat11
# food breadn bread11 bean11d
u6-2
# sky moonsuw moon13 sun41d snow21d
# food peari pear13 pie21d pea21
u6-3
# body hander ear13 head21d hand21
* planes s 5
u6-4
o animals 7 20 13
u6-5
# clothes cooatbp coat41d cap41 boot14
# animals lionsea seal11d snail11 lion14
u6-6
# winter sledico cold12 sled31d ice11d
~ mit,ten,but,ton mit-ten10 but-ton11
_ mbsh Mitten Button Sock Hat
u6-7
# school pencil pencil12 line51d pen21d
# food meath meat13 tea31d ham11d
_ aeio bOat shEep lIon
u6-8
# sky suntari rain14 star11d sun11
# animals beearcu crab24 cub52d bear31d bee12
u7-1
" milka milk The cat drinks ____ from a bowl.
" bookl book Mum reads me a ____ at bedtime.
" moons moon At night I can see the ____.
" snowa snow We make a big man out of ____.
* basket s 5
u7-2
" nesta nest The bird sits on its eggs in a ____.
" apples apples The basket is full of red ____.
" skatesn skates I slide on the ice with my ____.
" wetn wet It is raining and my coat is ____.
" beds bed At night I sleep in my ____.
u7-3
" honeyt honey The bear loves to eat ____.
" teethn teeth I brush my ____ before bed.
" cookies cookies We baked a tray of sweet ____.
+ ttreenai rain23 train31d tree31 tent15
u7-4
o long 4 20 17 1
" ladders ladder I climb the tree on a ____.
" sledges sledge I go down the snowy hill on a ____.
u7-5
" frienda friend I play in the park with my ____.
" doorb door I open the ____ with a key.
" shoest shoes I put on my new ____ and go out.
" sunf sun In the morning the ____ comes up.
" balls ball I kick the ____ into the goal.
u7-6
" woolf wool The sheep gives us soft ____.
" autumn autumn In ____ the leaves fall from the trees.
* master r 6
u7-7
" swima swim Fish ____ in the sea.
" tabler table We all eat at the big ____.
* planet t 6
" caken cake My birthday ____ has six candles.
+ starin train12 rain31d ant51d star11d
u7-8
" mittens mittens My hands are warm in my ____.
+ castlleb cat23d ball14 table41d castle11 bat43
+ pencil pencil12 pen21d pin51d
u8-1
< topena top pot ten net pan nap
" pinka pink The pig has a ____ nose.
" gardenp garden Grandma grows flowers in her ____.
= hatcr hat cat car
u8-2
= catpmo cat cap map mop
< tubgm tub but gum mug
" present present I open my birthday ____.
< nowsa now won saw was
u8-3
= dogle dog log leg
< starloop star rats loop pool
" blanket blanket My soft ____ keeps me warm in bed.
* silent l 6
u8-4
o gold 5 20 14
" treasure treasure A chest full of ____ lay on the island.
< stepar step pets part trap
u8-5
= cakelib cake lake like bike
" musicat music I dance when I hear ____.
= henpaf hen pen pan fan
* planets s 4
u8-6
" castler castle The king lives in a big ____.
= shipote ship shop stop step
" crownes crown The queen has a gold ____ on her head.
< wolfkeep wolf flow keep peek
u8-7
= boatcg boat coat goat
# animals lionsate snail11 lion51d seal11d ant13
" squirrel squirrel The ____ hides its nuts in the tree.
_ aeio stAr nOse whEel
u8-8
" friends friends I dance at the feast with all my ____.
+ snailtr train12 rain31d snail51d star11d nail34
+ planetm planet11 lamp21d plant24
`;

/** What each word is, told without saying it: read out for who does not see its picture, shown on the ladder, said by the friend when a picture is touched. A word a line. */
export const CLUES = `
pot You cook soup in it.
top A toy that spins and spins.
cat It purrs and chases mice.
hat You wear it on your head.
net You catch butterflies in it.
hen She lays eggs and clucks.
sun It keeps us warm by day.
bus It takes many people round the town.
box You can put things in it and close it.
fox It is red and sly, with a bushy tail.
cow She gives us milk.
owl It hoots at night.
map It shows the way to the treasure.
pan You fry eggs in it.
car It has four wheels and a driver.
star It twinkles in the night sky.
web A spider makes it.
bed You sleep in it.
plant It is green and grows in a pot.
ant A tiny insect that works all day.
tap Turn it and water comes.
nest A bird's home, up in a tree.
boat It floats on the lake.
bat It flies at night and sleeps upside down.
dog It wags its tail and barks.
pie It is baked, with fruit inside.
pen You write with it, in ink.
pin It holds paper on the wall.
bear It is big and furry and loves honey.
ear You hear with it.
train It runs on rails and has carriages.
rain It falls from the clouds.
wolf It howls at the moon.
lamp It lights up the room.
pear A green fruit, thin at the top.
horse It has a mane and gallops.
rose A red flower with thorns.
nose You smell flowers with it.
planet A round world that goes round the sun.
pig It has a round nose and loves mud.
bell It goes ding-dong.
cake It has candles on your birthday.
duck It swims on the pond and quacks.
fish It swims and has scales.
moon You see it at night, sometimes round.
leaf It is green and grows on a tree.
bread You slice it to make a sandwich.
tent You sleep in it when you camp.
sock You wear it inside your shoe.
key You open the door with it.
lemon A yellow fruit, very sour.
sheep It gives us wool.
table You eat your dinner at it.
soup You eat it hot, with a spoon.
tree It has a trunk, branches and leaves.
lion It has a mane and a mighty roar.
frog It is green and hops by the pond.
nut It has a hard shell and squirrels love it.
snail It is slow and carries its house.
clock It tells you the time.
house You live in it.
plane It flies people across the sky.
nail You hit it with a hammer.
chair You sit on it.
kite It flies in the wind on a string.
plum A small purple fruit.
ship A very big boat that sails the sea.
ring You wear it on your finger.
mouse It is small, squeaks and loves cheese.
goat It has horns and a little beard.
crab It walks sideways on the beach.
apple A red fruit that grows in an orchard.
rabbit It has long ears and hops.
carrot It is orange and rabbits love it.
robot A machine that walks and talks.
monkey It climbs trees and eats bananas.
flower It smells sweet and bees visit it.
tower A tall building with many stairs.
rainbow Seven colours in the sky after rain.
sunflower A tall yellow flower that looks at the sun.
rocket It flies to the stars.
basket You carry fruit in it.
pencil You draw with it, and its tip gets blunt.
turtle It is slow and has a shell.
butterfly It has bright wings and was a caterpillar.
elephant It is huge and has a trunk.
ladder You climb it, step by step.
spider It has eight legs.
tractor The farmer drives it in the field.
umbrella It keeps you dry in the rain.
balloon It is full of air and flies away.
banana A long yellow fruit that you peel.
plate You eat your lunch from it.
mushroom It grows in the woods and has a cap.
mitten It keeps your hand warm in winter.
button It closes your coat.
ball It is round and it bounces.
castle The king's house, with towers.
wheel It is round and turns under a car.
cap A hat with a peak in front.
mop You wash the floor with it.
log A piece of a tree trunk.
leg You stand on it. You have two.
lake Water with land all round it.
like I ____ ice cream very much.
bike It has two wheels and pedals.
fan It blows cool air when you are hot.
shop You buy things there.
stop A red light tells you to ____.
step One, two! You take it with your foot.
coat You wear it when it is cold.
`;
