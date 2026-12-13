// Opening lines: each move is [SAN, short explanation]. side is the colour the learner plays.
const OPENINGS=[
{id:'italian',name:'Italian Game',side:'w',level:'Beginner',desc:'Develop fast, aim the bishop at f7 and build a big centre with c3 and d4.',moves:[
 ['e4','Grab the centre and open lines for your queen and light-squared bishop.'],
 ['e5','Black mirrors you and claims the centre too.'],
 ['Nf3','Develop with a threat: the knight attacks the e5 pawn.'],
 ['Nc6','Black defends e5 by developing a knight.'],
 ['Bc4','The bishop points at f7, the weakest square near Black\'s king.'],
 ['Bc5','Black copies the idea and eyes f2.'],
 ['c3','Prepare d4 to build a strong pawn centre.'],
 ['Nf6','Black develops and hits your e4 pawn.'],
 ['d4','Strike in the centre. You now have the more active position.']]},
{id:'ruy',name:'Ruy Lopez',side:'w',level:'Intermediate',desc:'Pressure the knight that defends e5, castle quickly and squeeze slowly.',moves:[
 ['e4','Take the centre.'],
 ['e5','Black does the same.'],
 ['Nf3','Attack e5 while developing.'],
 ['Nc6','Black defends.'],
 ['Bb5','Pin pressure on the knight that guards e5.'],
 ['a6','The Morphy Defence: Black asks the bishop what it wants.'],
 ['Ba4','Keep the bishop on the diagonal instead of trading.'],
 ['Nf6','Black develops and counterattacks e4.'],
 ['O-O','Castle first. If Black grabs e4, Re1 wins it back.'],
 ['Be7','Black gets ready to castle too. This is the main line.']]},
{id:'qg',name:'Queen\'s Gambit',side:'w',level:'Beginner',desc:'Offer a wing pawn to win control of the centre. Solid and classical.',moves:[
 ['d4','Take the centre with the queen\'s pawn.'],
 ['d5','Black matches you.'],
 ['c4','The gambit: you offer the c-pawn to pull Black\'s d-pawn away from the centre.'],
 ['e6','The Declined line: Black keeps a firm grip on d5.'],
 ['Nc3','Add more pressure to d5.'],
 ['Nf6','Black defends d5 again.'],
 ['Bg5','Pin the knight that guards d5.'],
 ['Be7','Black breaks the pin and prepares to castle.']]},
{id:'london',name:'London System',side:'w',level:'Beginner',desc:'The same easy setup nearly every game: pawns on d4, e3, c3 and a bishop on f4.',moves:[
 ['d4','Start with the queen\'s pawn.'],
 ['d5','Black takes a share of the centre.'],
 ['Bf4','The signature move: get the dark-squared bishop out before playing e3.'],
 ['Nf6','Black develops.'],
 ['e3','Support d4 and open the way for the other bishop.'],
 ['e6','Black builds a solid wall.'],
 ['Nf3','Develop the kingside knight.'],
 ['c5','Black challenges your d4 pawn.'],
 ['c3','Keep the pawn chain strong.'],
 ['Nc6','Black adds pressure on d4.'],
 ['Nbd2','Finish the setup. Next comes Bd3 and castling.']]},
{id:'sicilian',name:'Sicilian Defence',side:'b',level:'Intermediate',desc:'Fight for the centre from the side and play for a win with Black.',moves:[
 ['e4','White opens with the king\'s pawn.'],
 ['c5','The Sicilian: control d4 from the wing and create an unbalanced game.'],
 ['Nf3','White develops and prepares d4.'],
 ['d6','Guard e5 and open your light-squared bishop.'],
 ['d4','White opens the centre.'],
 ['cxd4','Trade your wing pawn for White\'s centre pawn.'],
 ['Nxd4','White recaptures.'],
 ['Nf6','Develop with a threat on e4.'],
 ['Nc3','White defends e4.'],
 ['a6','The Najdorf: a flexible move that keeps White\'s pieces off b5.']]},
{id:'french',name:'French Defence',side:'b',level:'Beginner',desc:'A rock-solid pawn chain. Black hits back at White\'s centre later.',moves:[
 ['e4','White opens with the king\'s pawn.'],
 ['e6','Prepare d5 with solid support.'],
 ['d4','White takes the whole centre.'],
 ['d5','Challenge e4 straight away.'],
 ['Nc3','White defends e4.'],
 ['Nf6','Attack e4 again. This is the Classical French.']]},
{id:'caro',name:'Caro-Kann Defence',side:'b',level:'Beginner',desc:'Like the French, but your light-squared bishop gets out before e6.',moves:[
 ['e4','White opens with the king\'s pawn.'],
 ['c6','Prepare d5 while keeping the c8 bishop free.'],
 ['d4','White builds the centre.'],
 ['d5','Hit e4.'],
 ['Nc3','White defends.'],
 ['dxe4','Take the pawn.'],
 ['Nxe4','White recaptures with the knight.'],
 ['Bf5','Develop the bishop with tempo, attacking the knight. This is the point of the Caro-Kann.']]},
{id:'scandi',name:'Scandinavian Defence',side:'b',level:'Beginner',desc:'Hit the centre on move one. Simple, direct and easy to learn.',moves:[
 ['e4','White opens with the king\'s pawn.'],
 ['d5','Challenge e4 immediately.'],
 ['exd5','White takes.'],
 ['Qxd5','Recapture with the queen.'],
 ['Nc3','White gains time by attacking the queen.'],
 ['Qa5','Step aside to a safe square that still pins the c3 knight to the king.']]},
// ---- more White openings ----
{id:'scotch',name:'Scotch Game',side:'w',level:'Beginner',desc:'Open the centre on move three and get fast, free piece play.',moves:[
 ['e4','Take the centre.'],['e5','Black does the same.'],['Nf3','Attack e5.'],['Nc6','Black defends.'],
 ['d4','The Scotch: strike in the centre straight away.'],['exd4','Black takes.'],['Nxd4','Recapture with a centralised knight.'],
 ['Bc5','Black develops and hits your knight.'],['Be3','Defend the knight and develop.'],['Qf6','Black adds pressure on d4.'],
 ['c3','Support the knight with a pawn.'],['Nge7','Black develops, keeping f6 for the queen.']]},
{id:'vienna',name:'Vienna Game',side:'w',level:'Intermediate',desc:'Knight first, then an aggressive f4 push to open the f-file.',moves:[
 ['e4','Take the centre.'],['e5','Black does the same.'],['Nc3','The Vienna: develop and keep f4 available.'],['Nf6','Black develops.'],
 ['f4','The Vienna Gambit: hit e5 and open lines.'],['d5','Black strikes back in the centre.'],['fxe5','Take on e5 and gain space.'],
 ['Nxe4','Black grabs the e4 pawn.'],['Nf3','Develop and protect e5.']]},
{id:'kingsgambit',name:'King\'s Gambit',side:'w',level:'Intermediate',desc:'The romantic gambit: give a pawn on move two for a quick attack.',moves:[
 ['e4','Take the centre.'],['e5','Black does the same.'],['f4','Offer the f-pawn to deflect e5.'],['exf4','Black accepts the gambit.'],
 ['Nf3','Stop Qh4+ and develop.'],['g5','Black tries to hold the extra pawn.'],['h4','Undermine the g5 pawn at once.'],
 ['g4','Black attacks your knight.'],['Ne5','The Kieseritzky: the knight jumps to a strong central square.']]},
{id:'evans',name:'Evans Gambit',side:'w',level:'Intermediate',desc:'Sacrifice the b-pawn in the Italian to win time and build a big centre.',moves:[
 ['e4','Take the centre.'],['e5','Black does the same.'],['Nf3','Attack e5.'],['Nc6','Black defends.'],['Bc4','Aim at f7.'],['Bc5','Black copies.'],
 ['b4','The Evans Gambit: offer a pawn to gain time on the bishop.'],['Bxb4','Black accepts.'],['c3','Hit the bishop again and prepare d4.'],
 ['Ba5','Black keeps the bishop on the diagonal.'],['d4','Grab the centre with tempo. Your pieces come out fast.']]},
{id:'friedliver',name:'Fried Liver Attack',side:'w',level:'Beginner',desc:'A famous trap line: sacrifice a knight on f7 and chase the king.',moves:[
 ['e4','Take the centre.'],['e5','Black does the same.'],['Nf3','Attack e5.'],['Nc6','Black defends.'],['Bc4','Aim at f7.'],
 ['Nf6','The Two Knights Defence: Black counterattacks e4.'],['Ng5','Double the attack on f7.'],['d5','Black blocks the bishop.'],
 ['exd5','Take the pawn.'],['Nxd5','Black recaptures. This is the mistake that allows the Fried Liver.'],['Nxf7','Sacrifice the knight on f7!'],
 ['Kxf7','Black takes. The king is now exposed.'],['Qf3+','Check, attacking the pinned d5 knight.'],['Ke6','The king has to defend the knight.'],
 ['Nc3','Pile up on d5. White has a huge attack.']]},
{id:'english',name:'English Opening',side:'w',level:'Intermediate',desc:'Start on the flank with c4 and control the centre from the side.',moves:[
 ['c4','The English: control d5 from the wing.'],['e5','Black takes the centre.'],['Nc3','Develop and watch d5.'],['Nf6','Black develops.'],
 ['g3','Prepare a fianchetto on g2.'],['d5','Black grabs space.'],['cxd5','Trade off the centre pawn.'],['Nxd5','Black recaptures.'],
 ['Bg2','The bishop points straight at the knight on d5 and down the long diagonal.'],['Nb6','Black retreats to safety.']]},
{id:'catalan',name:'Catalan Opening',side:'w',level:'Advanced',desc:'Queen\'s Gambit ideas plus a powerful bishop on g2.',moves:[
 ['d4','Take the centre.'],['Nf6','Black develops.'],['c4','Grab more space.'],['e6','Black prepares d5.'],
 ['g3','The Catalan: fianchetto the light-squared bishop.'],['d5','Black takes the centre.'],['Bg2','The bishop eyes the long diagonal.'],
 ['Be7','Black gets ready to castle.'],['Nf3','Develop.'],['O-O','Black castles.'],['O-O','Castle too. Pressure on the queenside comes next.']]},
// ---- more Black openings ----
{id:'dragon',name:'Sicilian Dragon',side:'b',level:'Advanced',desc:'A sharp Sicilian with a fianchettoed bishop breathing fire down the long diagonal.',moves:[
 ['e4','White opens with the king\'s pawn.'],['c5','The Sicilian.'],['Nf3','White develops.'],['d6','Control e5.'],['d4','White opens the centre.'],
 ['cxd4','Trade wing pawn for centre pawn.'],['Nxd4','White recaptures.'],['Nf6','Hit e4.'],['Nc3','White defends.'],
 ['g6','The Dragon: the bishop goes to g7.']]},
{id:'berlin',name:'Berlin Defence',side:'b',level:'Advanced',desc:'The rock-solid answer to the Ruy Lopez, famous at world-championship level.',moves:[
 ['e4','White opens with the king\'s pawn.'],['e5','Match the centre.'],['Nf3','White attacks e5.'],['Nc6','Defend.'],['Bb5','The Ruy Lopez.'],
 ['Nf6','The Berlin: counterattack e4.'],['O-O','White castles.'],['Nxe4','Take the pawn.'],['d4','White opens the centre.'],
 ['Nd6','Retreat and hit the bishop.'],['Bxc6','White takes.'],['dxc6','Recapture towards the centre.'],['dxe5','White takes on e5.'],
 ['Nf5','The knight goes to its best square.'],['Qxd8+','White trades queens.'],['Kxd8','The famous Berlin endgame. Very hard to beat.']]},
{id:'petrov',name:'Petrov Defence',side:'b',level:'Intermediate',desc:'Mirror White\'s knight attack. Very solid and drawish at the top level.',moves:[
 ['e4','White opens with the king\'s pawn.'],['e5','Match the centre.'],['Nf3','White attacks e5.'],['Nf6','The Petrov: counterattack instead of defending.'],
 ['Nxe5','White takes.'],['d6','Kick the knight first. Taking e4 at once is a known trap.'],['Nf3','The knight retreats.'],
 ['Nxe4','Now win the pawn back.'],['d4','White builds the centre.'],['d5','Support your knight.']]},
{id:'slav',name:'Slav Defence',side:'b',level:'Intermediate',desc:'Defend d5 with the c-pawn and keep your light bishop free.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['d5','Match the centre.'],['c4','The Queen\'s Gambit.'],['c6','The Slav: support d5 with the c-pawn.'],
 ['Nf3','White develops.'],['Nf6','Develop.'],['Nc3','White adds pressure.'],['dxc4','Take the pawn now that b5 can protect it.'],
 ['a4','White stops b5.'],['Bf5','The bishop comes out before e6.']]},
{id:'qga',name:'Queen\'s Gambit Accepted',side:'b',level:'Beginner',desc:'Take the gambit pawn, then give it back for easy development.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['d5','Match the centre.'],['c4','The Queen\'s Gambit.'],['dxc4','Accept the pawn.'],
 ['Nf3','White develops.'],['Nf6','Develop.'],['e3','White prepares to win the pawn back.'],['e6','Open the bishop.'],
 ['Bxc4','White regains the pawn.'],['c5','Hit the centre. A comfortable position for Black.']]},
{id:'kid',name:'King\'s Indian Defence',side:'b',level:'Advanced',desc:'Let White build a big centre, then attack it and the white king.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['Nf6','Develop and control e4.'],['c4','White grabs space.'],['g6','Prepare to fianchetto.'],
 ['Nc3','White develops.'],['Bg7','The bishop goes to the long diagonal.'],['e4','White builds a big centre.'],['d6','Control e5.'],
 ['Nf3','White develops.'],['O-O','Castle first.'],['Be2','White prepares to castle.'],['e5','Strike back at the centre.']]},
{id:'nimzo',name:'Nimzo-Indian Defence',side:'b',level:'Advanced',desc:'Pin the c3 knight and fight for e4. One of the most respected defences.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['Nf6','Develop.'],['c4','White grabs space.'],['e6','Open the bishop.'],
 ['Nc3','White prepares e4.'],['Bb4','The Nimzo-Indian: pin the knight that controls e4.'],['e3','White plays solidly.'],
 ['O-O','Castle.'],['Bd3','White develops.'],['d5','Take your share of the centre.']]},
{id:'grunfeld',name:'Grünfeld Defence',side:'b',level:'Advanced',desc:'Give White the centre, then knock it down with pieces.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['Nf6','Develop.'],['c4','White grabs space.'],['g6','Prepare the fianchetto.'],
 ['Nc3','White develops.'],['d5','The Grünfeld: challenge the centre at once.'],['cxd5','White takes.'],['Nxd5','Recapture.'],
 ['e4','White kicks the knight and builds a centre.'],['Nxc3','Trade knights.'],['bxc3','White recaptures.'],['Bg7','Aim the bishop at the big centre.']]},
{id:'dutch',name:'Dutch Defence',side:'b',level:'Intermediate',desc:'Grab e4 with the f-pawn and play for a kingside attack.',moves:[
 ['d4','White opens with the queen\'s pawn.'],['f5','The Dutch: control e4 from the side.'],['g3','White fianchettoes.'],['Nf6','Develop.'],
 ['Bg2','The bishop on the long diagonal.'],['e6','Open your bishop.'],['Nf3','White develops.'],['Be7','Prepare to castle.'],
 ['O-O','White castles.'],['O-O','Castle too.']]},
{id:'pirc',name:'Pirc Defence',side:'b',level:'Intermediate',desc:'Let White take the centre, fianchetto, and strike back later.',moves:[
 ['e4','White opens with the king\'s pawn.'],['d6','Control e5 quietly.'],['d4','White takes the centre.'],['Nf6','Hit e4.'],
 ['Nc3','White defends.'],['g6','Prepare the fianchetto.'],['Nf3','White develops.'],['Bg7','Bishop on the long diagonal.'],
 ['Be2','White prepares to castle.'],['O-O','Castle.']]},
{id:'alekhine',name:'Alekhine\'s Defence',side:'b',level:'Intermediate',desc:'Tempt White\'s pawns forward, then attack them.',moves:[
 ['e4','White opens with the king\'s pawn.'],['Nf6','Alekhine\'s Defence: attack e4 right away.'],['e5','White chases the knight.'],
 ['Nd5','The knight hops to the centre.'],['d4','White builds a big pawn centre.'],['d6','Start attacking the e5 pawn.'],
 ['Nf3','White defends e5.'],['Bg4','Pin the defender.']]}];
// Moves are compared without check signs.
OPENINGS.forEach(o=>o.moves.forEach(m=>{m[0]=m[0].replace(/[+#]/g,'')}));
