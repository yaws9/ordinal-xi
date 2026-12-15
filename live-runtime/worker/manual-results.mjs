// Finals the provider never delivered (feed outage 12–13 Dec 2026, see DEPLOY.md).
// Each score was checked against at least two independent published sources
// (ESPN, AFP, league/club sites, Flashscore, Sky). Team names are the archive's own.
// Provider fixture IDs where the provider listed the match; negative IDs otherwise.
// Merged into the live-Elo ledger after the R2 day files, so a stale "NS" snapshot
// of the same fixture cannot overwrite it.
const F=(id,league,date,home,hg,ag,away)=>({id,date,status:'FT',league:{id:league,name:''},home:{id:null,name:home},away:{id:null,name:away},goals:{home:hg,away:ag},score:{extratime:{home:null,away:null}},source:'manual'});
export const MANUAL_RESULTS=[
 // Saturday 12 December 2026
 F(1584495,203,'2026-12-12T10:30:00Z','BB Erzurumspor',0,1,'Kasımpaşa'),
 F(1570488,140,'2026-12-12T13:00:00Z','Levante Ud',3,3,'Deportivo Alavés'),
 F(1584493,203,'2026-12-12T13:00:00Z','Alanyaspor',1,2,'Samsunspor'),
 F(1550228,135,'2026-12-12T14:00:00Z','Cagliari',0,0,'Venezia'),
 F(1575250,78,'2026-12-12T14:30:00Z','Borussia Dortmund',4,2,'Augsburg'),
 F(1575251,78,'2026-12-12T14:30:00Z','Stuttgart',2,1,'Union Berlin'),
 F(1575254,78,'2026-12-12T14:30:00Z','1 FC Koeln',4,1,'RB Leipzig'),
 F(1575256,78,'2026-12-12T14:30:00Z','SC Paderborn 07',1,4,'SV Elversberg'),
 F(1557511,39,'2026-12-12T15:00:00Z','Fulham',0,2,'Brentford'),
 F(1557513,39,'2026-12-12T15:00:00Z','Ipswich Town',0,3,'Newcastle United'),
 F(1557514,39,'2026-12-12T15:00:00Z','Liverpool',0,0,'Leeds United'),
 F(1570492,140,'2026-12-12T15:15:00Z','Villarreal',2,0,'Rayo Vallecano'),
 F(1584496,203,'2026-12-12T16:00:00Z','Eyüpspor',0,4,'Galatasaray'),
 F(1552852,61,'2026-12-12T16:15:00Z','PSG',2,0,'Paris FC'),
 F(1550233,135,'2026-12-12T17:00:00Z','Lecce',0,1,'Sassuolo Calcio'),
 F(1557515,39,'2026-12-12T17:30:00Z','Manchester City',3,3,'Chelsea'),
 F(1570489,140,'2026-12-12T17:30:00Z','Malaga CF',0,6,'FC Barcelona'),
 F(1575249,78,'2026-12-12T17:30:00Z',"Borussia M'gladbach",2,2,'Eintracht Frankfurt'),
 F(1550229,135,'2026-12-12T19:45:00Z','Como',2,1,'Bologna'),
 F(1552846,61,'2026-12-12T19:45:00Z','Angers SCO',1,0,'Strasbourg'),
 F(1552848,61,'2026-12-12T19:45:00Z','Brest',0,1,'Estac Troyes'),
 F(1552849,61,'2026-12-12T19:45:00Z','Le Havre',2,0,'Le Mans FC'),
 F(1552851,61,'2026-12-12T19:45:00Z','Nice',1,2,'Lens'),
 F(1570484,140,'2026-12-12T20:00:00Z','Real Betis',1,1,'Racing Santander'),
 // Sunday 13 December 2026
 F(-2026121301,203,'2026-12-13T10:30:00Z','Kocaelispor',2,1,'Genclerbirligi'),
 F(-2026121302,135,'2026-12-13T11:30:00Z','Lazio',2,1,'Roma'),
 F(-2026121303,140,'2026-12-13T13:00:00Z','Atlético Madrid',2,2,'Valencia'),
 F(-2026121304,203,'2026-12-13T13:00:00Z','Rizespor',2,0,'İstanbul Başakşehir'),
 F(-2026121305,203,'2026-12-13T13:00:00Z','Göztepe',3,1,'Konyaspor'),
 F(-2026121306,39,'2026-12-13T14:00:00Z','Sunderland AFC',2,2,'Nottingham Forest'),
 F(-2026121307,39,'2026-12-13T14:00:00Z','Brighton & Hove Albion',2,1,'Everton'),
 F(-2026121308,39,'2026-12-13T14:00:00Z','Arsenal FC',4,1,'AFC Bournemouth'),
 F(-2026121309,135,'2026-12-13T14:00:00Z','Inter',3,3,'Torino'),
 F(-2026121310,61,'2026-12-13T14:00:00Z','FC Lorient',2,0,'Lille'),
 F(-2026121311,78,'2026-12-13T14:30:00Z','Mainz 05',1,4,'Freiburg'),
 F(-2026121312,140,'2026-12-13T15:15:00Z','Deportivo La Coruna',1,1,'Athletic Club'),
 F(-2026121313,203,'2026-12-13T16:00:00Z','Fenerbahçe',3,1,'Trabzonspor'),
 F(-2026121314,61,'2026-12-13T16:15:00Z','Rennes',4,2,'Monaco'),
 F(-2026121315,39,'2026-12-13T16:30:00Z','Coventry City',0,6,'Aston Villa'),
 F(-2026121316,78,'2026-12-13T16:30:00Z','Hoffenheim',3,1,'Bayern München'),
 F(-2026121317,135,'2026-12-13T17:00:00Z','Parma',1,0,'Acf Fiorentina'),
 F(-2026121318,140,'2026-12-13T17:30:00Z','Real Sociedad',2,0,'Getafe'),
 F(-2026121319,78,'2026-12-13T18:30:00Z','Werder Bremen',0,3,'Bayer Leverkusen'),
 F(-2026121320,39,'2026-12-13T19:00:00Z','Crystal Palace',2,1,'Manchester United'),
 F(-2026121321,135,'2026-12-13T19:45:00Z','Napoli',1,1,'Milan'),
 F(-2026121322,61,'2026-12-13T19:45:00Z','Olympique Lyon',1,2,'Olympique Marseille'),
 F(-2026121323,140,'2026-12-13T20:00:00Z','Real Madrid',5,0,'Osasuna'),
];
