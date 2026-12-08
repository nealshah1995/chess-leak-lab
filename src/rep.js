const REP=[
{id:'italian',side:'w',group:'White repertoire · 1.e4',name:'Italian Game',eco:'C50–C54',fams:['Italian Game','Two Knights Defense','Giuoco Piano'],
 about:'1.e4 e5 2.Nf3 Nc6 3.Bc4. The bishop aims at f7, the weakest square in Black\'s camp, and White builds slowly with c3, d3, castling and a knight tour Nbd2–f1–g3. It is easy to learn, it suits club players, and the plans repeat from game to game.',
 plans:['Play c3 and d3 first, castle, then Re1 and the knight maneuver Nbd2–f1–g3 toward the kingside.','Push a4 to gain space on the queenside and stop ...b5 from chasing your bishop.','Break with d3–d4 only once your pieces are developed; until then keep the center closed and slow.','In the 5.d4 lines, open the center early while Black\'s king is still in the middle.'],
 traps:['After 3...Nd4?! don\'t grab with Nxe5?? because ...Qg5 hits e5 and g2. Just trade on d4 and castle.','Don\'t play an early Ng5 against a castled king without support; it usually just loses time.'],
 lines:[
 {id:'it1',name:'Giuoco Pianissimo: 3...Bc5 4.c3 Nf6 5.d3',m:'e4 e5 Nf3 Nc6 Bc4 {The Italian. The bishop eyes f7.} Bc5 c3 {Prepares d4 and gives the bishop a retreat to c2 later.} Nf6 d3 {The slow, modern approach: keep e4 protected and build up.} d6 O-O O-O Re1 a6 a4 {Space on the queenside. If ...b5 now, axb5 opens the a-file for your rook.} Ba7 Nbd2 h6 h3 {Stops ...Bg4 and ...Ng4 so your pieces can regroup.} Re8 Nf1 {The key maneuver: this knight heads for g3, eyeing f5 and h5.} Be6 Ng3'},
 {id:'it2',name:'Two Knights: 3...Nf6 4.d3',m:'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 {Calm. The sharp 4.Ng5 leads to forcing theory; 4.d3 keeps the game in your hands.} Be7 O-O O-O Re1 d6 c3 {Builds the same structure as in the Pianissimo: c3, d3, Re1.} Na5 Bb5 {Keep the bishop. If it goes to b3 it gets traded by ...Nxb3.} a6 Ba4 b5 Bc2 {The bishop is safe on c2 and still points at the kingside.} c5 Nbd2 {The knight heads to f1 and g3 again.}'},
 {id:'it3',name:'Central break: 3...Bc5 4.c3 Nf6 5.d4',m:'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 {The classical, sharper choice: claim the center immediately.} exd4 e5 {Kick the f6 knight before Black can strike with ...d5 in peace.} d5 {Black must counterattack; retreating the knight is passive.} Bb5 Ne4 cxd4 Bb6 Nc3 {Challenge the strong e4 knight.} O-O Be3 {Solid development. White keeps a big center.}'},
 {id:'it4',name:'Trap alert: 3...Nd4?!',m:'e4 e5 Nf3 Nc6 Bc4 Nd4 {A trap. It invites 4.Nxe5?, when 4...Qg5 attacks the knight and g2 at once.} Nxd4 {Simply trade. Black has wasted time with the knight.} exd4 O-O {Castle, then c3 to remove the d4 pawn. White is clearly better developed and Black\'s knight trip cost two tempi.}'}
 ]},
{id:'philidor',side:'w',group:'White repertoire · 1.e4',name:'Against the Philidor',eco:'C41',fams:['Philidor Defense'],
 about:'1.e4 e5 2.Nf3 d6. Black defends e5 with a pawn, which is solid but passive because the f8 bishop is blocked. White plays d4 at once and develops fast.',
 plans:['Strike with 3.d4 immediately and recapture on d4 with the knight.','Develop Nc3, Be2 or Bc4, castle short, and use your extra space.','Watch for the early ...Bg4 pin: taking on e5 often wins material.'],
 traps:['If Black pins with 3...Bg4?, then 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 hits f7 and b7 at once.'],
 lines:[
 {id:'ph1',name:'Main line: 3.d4 exd4',m:'e4 e5 Nf3 d6 d4 {Hit the center right away.} exd4 Nxd4 {Your knight is beautifully centralized.} Nf6 Nc3 Be7 Be2 {Simple and safe. Bc4 is also good.} O-O O-O {White has more space and an easy position to play.} Re8 Re1'},
 {id:'ph2',name:'Punishing 3...Bg4?',m:'e4 e5 Nf3 d6 d4 Bg4 {A natural-looking mistake.} dxe5 {Attack the pinned knight\'s defender.} Bxf3 Qxf3 dxe5 Bc4 {Now Qxf7# is threatened, and Qb3 will also hit b7.} Nf6 Qb3 {The double attack on f7 and b7. Black loses material.} Qe7 Qxb7 {White wins a pawn and the a8 rook is in danger.}'}
 ]},
{id:'alapin',side:'w',group:'White repertoire · 1.e4',name:'Alapin Sicilian (2.c3)',eco:'B22',fams:['Sicilian Defense'],
 about:'1.e4 c5 2.c3. Instead of memorizing the Open Sicilian, White prepares d4 so that a pawn, not a knight, recaptures in the center. Black\'s most popular systems in the Sicilian simply don\'t apply.',
 plans:['Get d4 in and recapture with the c-pawn for a broad center.','Against 2...d5, develop quickly; Black\'s queen in the center will be chased.','Against 2...Nf6, push e5 and chase the knight; aim for a lead in development.','Against 2...e6, play d4 and e5 to reach a French Advance-style structure.'],
 traps:['Don\'t play an early Qb3 or Bc4 without checking ...Qb6 or ...Qa5+ tactics.'],
 lines:[
 {id:'al1',name:'2...d5: queen in the center',m:'e4 c5 c3 {Prepares d4.} d5 exd5 Qxd5 d4 {White now has a free center; Black\'s queen is exposed.} Nf6 Nf3 Bg4 Be2 e6 O-O Nc6 Be3 {Solid development. Next comes Nbd2 or h3.} cxd4 cxd4 Be7 Nc3 {Gaining a tempo on the queen.} Qd6'},
 {id:'al2',name:'2...Nf6: push e5',m:'e4 c5 c3 Nf6 e5 {Chase the knight. With c3 played, ...Nd5 can\'t be met by Nc3, but White will gain time anyway.} Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6 Bc4 {Hit the d5 knight.} Nb6 Bb5 dxe5 Nxe5 {A strong central knight.} Bd7 Nxd7 Qxd7 Nc3 e6 O-O Be7'},
 {id:'al3',name:'2...e6: French structure',m:'e4 c5 c3 e6 d4 d5 e5 {Now it\'s an Advance French where Black has already committed ...c5.} Nc6 Nf3 Qb6 a3 {Prepares b4 and keeps ...Nb4 or ...Bb4 out.} c4 Nbd2 Na5 Be2 Bd7 O-O {Plan: Re1, Nf1, and a kingside attack.}'}
 ]},
{id:'french-adv',side:'w',group:'White repertoire · 1.e4',name:'French Advance (3.e5)',eco:'C02',fams:['French Defense'],
 about:'1.e4 e6 2.d4 d5 3.e5. White grabs space and locks in Black\'s light-squared bishop. Black attacks the d4 pawn with ...c5, ...Nc6 and ...Qb6; White defends with c3 and Nf3.',
 plans:['Keep the pawn chain d4–e5 intact; support d4 with c3 and Nf3.','Use the space on the kingside: Bd3, castle, and attack toward Black\'s king.','The a3 and b4 plan gains queenside space and stops ...Bb4 and ...Nb4.'],
 traps:['Don\'t play 6.Bd3?! cxd4 7.cxd4 Bd7 unless you know the Milner-Barry gambit; the d4 pawn usually just drops.'],
 lines:[
 {id:'fr1',name:'Main line: 5...Qb6 6.a3',m:'e4 e6 d4 d5 e5 {Claim space; Black\'s c8 bishop is now hemmed in.} c5 c3 {Support d4 with a pawn.} Nc6 Nf3 Qb6 {Black piles up on d4.} a3 {Prepares b4 to gain queenside space.} c4 Nbd2 {Heading for f1 or b1-free play; the c4 pawn blocks Black\'s own counterplay.} Na5 Rb1 {Prepares b4 anyway.} Bd7 Be2'},
 {id:'fr2',name:'3...c5 4.c3 Qb6 with ...Bd7–b5',m:'e4 e6 d4 d5 e5 c5 c3 Qb6 Nf3 Bd7 {Black wants ...Bb5 to swap off the bad bishop.} Be2 Bb5 O-O {Simple: let Black trade; White keeps more space.} Bxe2 Qxe2 Qa6 Qxa6 {The endgame-ish position still favors White\'s space.} Nxa6'}
 ]},
{id:'caro-adv-w',side:'w',group:'White repertoire · 1.e4',name:'Caro-Kann Advance (3.e5)',eco:'B12',fams:['Caro-Kann Defense'],
 about:'1.e4 c6 2.d4 d5 3.e5. As in the French Advance, White takes space. Black\'s light-squared bishop gets out to f5 before ...e6, so White develops calmly and later pushes c4 or uses the space for an attack.',
 plans:['Short system: Nf3, Be2, O-O, then c3 or c4. Simple and safe.','Hit the f5 bishop later with Nh4 or g4 when it helps.','If Black plays ...c5, consider Be3 and recapturing toward the center.'],
 traps:['Don\'t overextend with an early g4 unless you know the lines; the bishop on f5 can retreat and your king gets drafty.'],
 lines:[
 {id:'ck1',name:'Short system: 4.Nf3 e6 5.Be2',m:'e4 c6 d4 d5 e5 {Take space.} Bf5 Nf3 e6 Be2 {Quiet development: castle, then c3 or c4.} c5 Be3 {Pressure c5; support d4.} Nd7 O-O Ne7 c4 {Hit Black\'s center from the side.}'},
 {id:'ck2',name:'4...e6 5.Be2 Nd7',m:'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 Nd7 O-O Ne7 Nbd2 {Heading to b3 or f1–g3.} h6 Nb3 {Eyeing a5 and c5; White has an easy plan.}'}
 ]},
{id:'scandi-w',side:'w',group:'White repertoire · 1.e4',name:'Against the Scandinavian',eco:'B01',fams:['Scandinavian Defense'],
 about:'1.e4 d5 2.exd5. Black brings the queen out early. White develops with tempo against it and grabs a lead in development.',
 plans:['Nc3 with tempo on the queen, then d4, Nf3, Bc4 and castle.','In the 2...Nf6 lines, keep the extra pawn or a strong center with d4 and c4.'],
 traps:['Watch for ...Bb4 pins on your Nc3 combined with queen pressure on e1/e2.'],
 lines:[
 {id:'sc1',name:'2...Qxd5 3.Nc3 Qa5',m:'e4 d5 exd5 Qxd5 Nc3 {Gain a tempo on the queen.} Qa5 d4 Nf6 Nf3 c6 Bc4 {Natural development; the bishop eyes f7.} Bf5 Bd2 {Unpins ideas around Nc3 and prepares Nd5 tricks.} e6 Qe2 {Followed by O-O-O or Ne5.} Bb4 O-O-O'},
 {id:'sc2',name:'2...Qxd5 3.Nc3 Qd6',m:'e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6 Be3 {Simple development; plan Qd2 and O-O-O, or g3 and Bg2.} Nc6 Qd2 Bf5 O-O-O'},
 {id:'sc3',name:'2...Nf6 3.d4',m:'e4 d5 exd5 Nf6 d4 {Let Black win the pawn back, but build a strong center.} Nxd5 Nf3 g6 Be2 Bg7 O-O O-O c4 {Kick the knight and take the center.} Nb6 Nc3'}
 ]},
{id:'pirc-w',side:'w',group:'White repertoire · 1.e4',name:'Against the Pirc and Modern',eco:'B07',fams:['Pirc Defense','Modern Defense'],
 about:'1.e4 d6 2.d4 Nf6 3.Nc3 g6. Black lets White build a big center and plans to undermine it later. The "150 Attack" (Be3, Qd2, f3 or h4, O-O-O) is direct and easy to learn.',
 plans:['Be3 and Qd2 aim to trade Black\'s g7 bishop with Bh6.','Push h4–h5 to open the h-file against Black\'s king.','Castle long and attack; Black\'s counterplay with ...b5 is slow.'],
 traps:['Don\'t allow ...Ng4 to hit your e3 bishop for free; f3 or h3 stops it.'],
 lines:[
 {id:'pi1',name:'150 Attack',m:'e4 d6 d4 Nf6 Nc3 g6 Be3 {Plan: Qd2 and Bh6.} c6 Qd2 Bg7 f3 {Supports e4 and stops ...Ng4.} b5 h4 {Straight at the king.} h5 Nh3 {Heading to g5 or f4.}'}
 ]},
{id:'petrov-w',side:'w',group:'White repertoire · 1.e4',name:'Against the Petrov',eco:'C42',fams:["Petrov's Defense",'Russian Game'],
 about:'1.e4 e5 2.Nf3 Nf6. Black counterattacks e4 instead of defending e5. Take on e5, but don\'t copy Black\'s next move.',
 plans:['3.Nxe5 d6 4.Nf3 Nxe4 5.d4: a symmetrical but slightly better position with active pieces.','Play Bd3, O-O, c4 and Re1 against the e4 knight.'],
 traps:['After 3.Nxe5, Black\'s 3...Nxe4? runs into 4.Qe2: if the knight moves, Nc6+ wins the queen.'],
 lines:[
 {id:'pe1',name:'Main line: 3.Nxe5 d6',m:'e4 e5 Nf3 Nf6 Nxe5 d6 {Correct. Black kicks the knight before taking e4.} Nf3 Nxe4 d4 d5 Bd3 {Point at the e4 knight and Black\'s kingside.} Nc6 O-O Be7 c4 {Undermine the e4 knight\'s support.} Nb4 Be2'},
 {id:'pe2',name:'Punishing 3...Nxe4?',m:'e4 e5 Nf3 Nf6 Nxe5 Nxe4 {A common mistake.} Qe2 {Pins the knight against the king: if it moves, Nc6+ uncovers check and wins the queen.} Qe7 Qxe4 d6 d4 {White simply keeps the extra pawn.} dxe5 dxe5'}
 ]},
{id:'london',side:'w',group:'White repertoire · 1.d4',name:'London System',eco:'D02',fams:['London System',"Queen's Pawn Opening",'Indian Defense','Jobava London System'],
 about:'1.d4 and 2.Bf4. The same setup against almost anything: pawns on d4, e3 and c3, bishop outside the chain on f4, knights on f3 and d2. Few lines to memorize, clear plans.',
 plans:['Set up d4, Bf4, e3, Nf3, c3, Nbd2, Bd3 and castle short.','Ne5 followed by f4 gives a kingside attack (the "Stonewall" idea).','Against ...c5 and ...Qb6, Qb3 meets the queen and keeps b2 safe.'],
 traps:['Watch for ...Qb6 hitting b2 early; Qb3 or Qc1 handles it.','Against ...Nh5 chasing the bishop, retreat to g3 or play Be5 before ...Nxf4.'],
 lines:[
 {id:'lo1',name:'Against ...d5 and ...e6',m:'d4 d5 Bf4 {The London bishop, developed before e3 locks it in.} Nf6 e3 e6 Nf3 c5 c3 {The solid triangle d4–e3–c3.} Nc6 Nbd2 Bd6 Bg3 {Keep the bishop; don\'t allow ...Bxf4 on Black\'s terms.} O-O Bd3 {Point at h7.}'},
 {id:'lo2',name:'Against ...c5 and ...Qb6',m:'d4 d5 Bf4 c5 e3 Nc6 c3 Qb6 {Black hits b2.} Qb3 {Offer a queen trade; b2 is defended.} c4 Qxb6 {Trade queens; the endgame is comfortable for White.} axb6 Na3 {The knight heads to b5 or c2, hitting c7 and b4.} Bf5 Nb5 {Pressure on c7 and a7.}'},
 {id:'lo3',name:'Against a King\'s Indian setup',m:'d4 Nf6 Bf4 g6 Nf3 Bg7 e3 O-O Be2 {Modest; h3 next keeps your bishop safe from ...Nh5.} d6 h3 {A useful escape square for the f4 bishop.} c5 c3'}
 ]},
{id:'e5-black',side:'b',group:'Black repertoire · vs 1.e4',name:'1...e5: the Open Games',eco:'C20–C99',fams:['Italian Game','Ruy Lopez','Scotch Game','Four Knights Game','Vienna Game',"King's Pawn Opening","Bishop's Opening",'Ponziani Opening','Two Knights Defense','Giuoco Piano'],
 about:'1.e4 e5. Classical, principled chess. You fight for the center from move one, develop knights before bishops, castle, and only then look for ...d5 breaks. The lines below cover what White plays most at club level.',
 plans:['Develop with ...Nc6, ...Nf6, ...Bc5 or ...Be7, castle quickly.','The ...d5 break is Black\'s main way to equalize; prepare it.','Against the Italian, mirror White\'s slow buildup: ...d6, ...a6, ...Ba7, ...h6, ...Re8.'],
 traps:['Against 4.Ng5 in the Two Knights, 5...Nxd5? allows the Fried Liver attack. Play 5...Na5.','Don\'t pin with ...Bg4 too early when White can hit f7 with Bc4 and Qb3.'],
 lines:[
 {id:'eb1',name:'Against the Italian (slow 4.d3 or 4.c3)',m:'e4 e5 Nf3 Nc6 Bc4 Bc5 {Mirror White and point at f2.} c3 Nf6 d3 d6 O-O a6 {Keep the bishop: if Na4 or b4, it can retreat to a7.} a4 Ba7 Re1 O-O h3 h6 {Stops Bg5 and Ng5.} Nbd2 Re8 {The position is balanced and rich.}'},
 {id:'eb2',name:'Two Knights: 4.Ng5 d5 5.exd5 Na5!',m:'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 {Attacking f7.} d5 exd5 Na5 {The main line. Never 5...Nxd5?, which allows the Fried Liver attack.} Bb5+ c6 dxc6 bxc6 Be2 h6 {Kick the knight; Black is a pawn down but far ahead in development.} Nf3 e4 {Black is a pawn down but far ahead in development, with ...Bd6 or ...Qd4 to follow. This is why 5...Na5 is the main line.}'},
 {id:'eb3',name:'Against the Scotch: 4...Nf6',m:'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 {Attack e4.} Nxc6 bxc6 e5 Qe7 {Pin the e-pawn to the king.} Qe2 Nd5 c4 Ba6 {Pins c4. The main line of the Mieses Scotch.}'},
 {id:'eb4',name:'Against the Ruy Lopez: Closed',m:'e4 e5 Nf3 Nc6 Bb5 a6 {Ask the bishop.} Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 {Trade off or chase the strong Spanish bishop.} Bc2 c5 d4 Qc7 {The Chigorin system: solid and well tested.}'},
 {id:'eb5',name:'Against the Vienna: 2...Nf6 3.f4 d5',m:'e4 e5 Nc3 Nf6 f4 d5 {Hit back in the center.} fxe5 Nxe4 Nf3 Be7 {Calm development; castle next.}'}
 ]},
{id:'caro-black',side:'b',group:'Black repertoire · vs 1.e4',name:'Caro-Kann Defense',eco:'B12–B19',fams:['Caro-Kann Defense'],
 about:'1.e4 c6 2.d4 d5. A solid alternative to 1...e5. Black supports ...d5 with the c-pawn so the light-squared bishop can come out before ...e6. Few early tactics; sound structures.',
 plans:['Develop the c8 bishop to f5 or g4 before ...e6.','In the Advance, strike with ...c5 and develop ...Nc6, ...Ne7.','In the Classical, trade bishops and castle; Black is rock-solid.'],
 traps:['In the Advance, don\'t leave the f5 bishop where g4 and h4 can trap it.'],
 lines:[
 {id:'cb1',name:'Advance: 3.e5 Bf5',m:'e4 c6 d4 d5 e5 Bf5 {Out before ...e6 locks it in.} Nf3 e6 Be2 c5 {Hit d4 at once.} Be3 Nd7 O-O Ne7 {Heading for c6 or f5-squares; solid.}'},
 {id:'cb2',name:'Classical: 3.Nc3 dxe4 4.Nxe4 Bf5',m:'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 {Don\'t let h5 trap the bishop.} Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6 {Solid. Castle long or short next.}'},
 {id:'cb3',name:'Exchange: 3.exd5 cxd5',m:'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 {Develop actively, hit f3.} Qb3 Qd7 Nd2 e6 Ngf3 Bxf3 Nxf3 Bd6 {Trade off White\'s good bishop; equal.}'},
 {id:'cb4',name:'Panov: 3.exd5 cxd5 4.c4',m:'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O O-O {Play against the isolated d4 pawn.}'}
 ]},
{id:'qgd',side:'b',group:'Black repertoire · vs 1.d4',name:"Queen's Gambit Declined",eco:'D30–D69',fams:["Queen's Gambit Declined","Queen's Gambit","Queen's Pawn Opening",'Slav Defense'],
 about:'1.d4 d5 2.c4 e6. The most trusted answer to the Queen\'s Gambit. Black holds d5 with a pawn, develops ...Nf6, ...Be7, castles, and frees the game later with ...c5 or ...e5.',
 plans:['...Nf6, ...Be7, ...O-O, ...h6 and ...b6 (Tartakower) is a reliable setup.','Free the position with ...c5 or ...dxc4 and ...e5 at the right moment.','Develop the problem bishop on c8 via b7 or after ...dxc4.'],
 traps:['Elephant Trap: if White grabs the pinned d5 pawn too early, ...Nxd5! Bxd8 Bb4+ wins a piece.'],
 lines:[
 {id:'qg1',name:'Main line: Tartakower setup',m:'d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 {Break the pin.} e3 O-O Nf3 h6 Bh4 b6 {The Tartakower: the c8 bishop goes to b7.}'},
 {id:'qg2',name:'Exchange variation',m:'d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 {Solid pawn structure.} Qc2 Be7 e3 Nbd7 Bd3 O-O Nge2 Re8 {Plan: ...Nf8 and ...Be6 or ...Ne4.}'},
 {id:'qg3',name:'Elephant Trap (if White grabs d5)',m:'d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 {Looks like it leaves d5 loose. It doesn\'t.} cxd5 exd5 Nxd5 {The mistake.} Nxd5 {The queen sacrifice that isn\'t.} Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8 {Black is a piece up.}'}
 ]},
{id:'vs-london',side:'b',group:'Black repertoire · vs 1.d4',name:'Against the London System',eco:'D02',fams:['London System','Jobava London System'],
 about:'1.d4 d5 2.Bf4. A Queen\'s Gambit-style setup with an early ...c5 hits White\'s center before the London triangle is complete.',
 plans:['...Nf6, ...c5, ...Nc6, ...e6 and ...Bd6 to challenge the f4 bishop.','The ...Qb6 idea hits b2; it\'s strongest before White plays Qb3.'],
 traps:['Don\'t grab on b2 with the queen if Nc3–b5 or Nb5 tactics can trap it.'],
 lines:[
 {id:'vl1',name:'...c5 and ...Bd6',m:'d4 d5 Bf4 Nf6 e3 c5 {Hit d4 straight away.} c3 Nc6 Nd2 e6 Ngf3 Bd6 {Offer the trade of White\'s best piece.} Bg3 O-O Bd3 b6 {Fianchetto; ...Bb7 next.}'}
 ]},
{id:'english-b',side:'b',group:'Black repertoire · vs other first moves',name:'Against the English: 1...e5',eco:'A20–A29',fams:['English Opening'],
 about:'1.c4 e5. A reversed Sicilian. Black takes the center with ...e5, ...Nf6, ...d5 and develops naturally.',
 plans:['Take space with ...e5 and ...d5.','After ...Nb6, develop with ...Nc6, ...Be7, ...O-O and ...Be6.'],
 traps:['Watch the long diagonal: White\'s Bg2 often pressures b7 and your d5 knight.'],
 lines:[
 {id:'en1',name:'Reversed Dragon',m:'c4 e5 Nc3 Nf6 g3 d5 {Seize the center.} cxd5 Nxd5 Bg2 Nb6 {Out of the Bg2 diagonal.} Nf3 Nc6 O-O Be7 {Solid development.}'}
 ]}
];
