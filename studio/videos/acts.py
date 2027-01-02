"""Long films told in acts (35-70 s). An act is (week it starts, sentence, least seconds, card). The film reaches the week when the
sentence begins, holds it for a moment and then runs to the next one, so the length follows the narrator.
  1. python3 videos/acts.py words     writes the sentences into script.json (push: the narrate workflow records them)
  2. ./live.sh /api/elo/live ; ARCHIVE=<main clone> python3 videos/acts.py data     lays out the time and writes data.json"""
import json,sys,re;from pathlib import Path;H=Path(__file__).parent;sys.path.insert(0,str(H.parent))
F={
'2027-01-02-united-liverpool-coaches':dict(kind='duel',a='Manchester United',b='Liverpool',title='United or Liverpool: the two coaches who changed it',caption='50 years of Man United v Liverpool. Only two coaches changed it. Who ends it next time? 👇 #MUFC #LFC',acts=[
 (None,'Manchester United or Liverpool? In fifty years, only two coaches changed the answer.',5,None),
 ('1976-12-20',"Liverpool start on top, with Bob Paisley.",4,['BOB PAISLEY','Liverpool start on top']),
 ('1986-11-10','Nineteen eighty-six. Alex Ferguson arrives, and United are far behind.',5,['ALEX FERGUSON','arrives at United, Nov 1986']),
 ('1992-03-23','It takes him more than five years. Then United go past.',5,['UNITED GO PAST','1992, under Ferguson']),
 ('2013-05-20','They stay there for the rest of his career. Then he retires.',5,['FERGUSON RETIRES','2013, still on top']),
 ('2015-10-12','Jurgen Klopp comes to Liverpool.',3.4,['JÜRGEN KLOPP','arrives at Liverpool, Oct 2015']),
 ('2018-02-26','Two years later, Liverpool are back on top.',4,['LIVERPOOL GO PAST','2018, under Klopp']),
 ('now','And today? Liverpool, by a hundred points.',4.4,None),(None,'Which coach turns it around next?',3.4,None)],t=['Yoorgen Klopp comes to Liverpool.']),
'2027-01-01-gala-fener-coaches':dict(kind='duel',a='Galatasaray',b='Fenerbahçe',title='Galatasaray or Fenerbahçe, coach by coach',caption='50 years of Galatasaray v Fenerbahçe, coach by coach. Who was the biggest? 👇 #Galatasaray #Fenerbahce',acts=[
 (None,'Galatasah-rye or Fenerbahche? Fifty years, coach by coach.',4.6,None),
 ('1976-12-20','Fenerbahche start on top.',3.4,['FENERBAHÇE','on top at the start']),
 ('1986-03-17','Nineteen eighty-six. Yoop Dervahl takes Galatasah-rye past them.',5,['JUPP DERWALL','Galatasaray go past, 1986']),
 ('1997-05-05','Nineteen ninety-seven. Fatih Terim. Galatasah-rye lead for seven years.',5.4,['FATİH TERİM','Galatasaray go past, 1997']),
 ('2004-05-10','Then Christoph Dowm. Fenerbahche lead for almost nine.',5,['CHRISTOPH DAUM','Fenerbahçe go past, 2004']),
 ('2018-11-05','Twenty eighteen. Terim is back, and so are Galatasah-rye.',5,['TERİM AGAIN','Galatasaray go past, 2018']),
 ('2021-12-06','Fenerbahche answer.',3.2,['FENERBAHÇE','go past again, 2021']),
 ('2024-08-12',"Then Okan Buruk goes past Mourinho's Fenerbahche.",4.6,['OKAN BURUK','Galatasaray go past, 2024']),
 ('now','And today? Galatasah-rye.',3.4,None),(None,'Which coach was the biggest?',3.2,None)],t=['Christoph Down brings Fenerbahche back, for almost nine years.','Jupp Derwall takes Galatasah-rye past them.','Then Okan Booroock goes past Mourinho.','Fah-tee Terreem. Galatasah-rye lead for seven years.']),
'2027-01-02-clasico-coaches':dict(kind='duel',a='Real Madrid',b='FC Barcelona',title='Real Madrid or Barcelona, coach by coach',caption='Real Madrid or Barcelona, coach by coach. Who changed it most? 👇 #ElClasico #LaLiga',acts=[
 (None,'Real Madrid or Barcelona? Fifty years, coach by coach.',4.6,None),
 ('1976-12-20','Barcelona start on top.',3,['BARCELONA','on top at the start']),
 ('1986-04-07','But the late eighties belong to Madrid.',4.4,['REAL MADRID','go past in 1986, for six years']),
 ('1992-03-23','Then Johan Cruyff. Barcelona go past.',4.2,['JOHAN CRUYFF','Barcelona go past, 1992']),
 ('2000-09-18','Vicente del Bosque brings Madrid back.',4,['VICENTE DEL BOSQUE','Real Madrid go past, 2000']),
 ('2004-06-14','Frank Rijkaard turns it again.',3.6,['FRANK RIJKAARD','Barcelona go past, 2004']),
 ('2008-10-13','Then Pep Guardiola. Barcelona lead for five years.',4.8,['PEP GUARDIOLA','Barcelona go past, 2008']),
 ('2016-10-17','Zinedine Zidane.',2.8,['ZINEDINE ZIDANE','Real Madrid go past, 2016']),
 ('2017-10-23','Ernesto Valverde.',2.8,['ERNESTO VALVERDE','Barcelona go past, 2017']),
 ('2021-05-17','Then Madrid, for almost five years.',4,['REAL MADRID','go past again, 2021']),
 ('2026-01-19','Until Hansi Flick.',3,['HANSI FLICK','Barcelona go past, 2026']),
 ('now','And today? Barcelona, by a hair.',3.6,None),(None,'Which coach changed it most?',3.2,None)],t=['Then Johan Croyf. Barcelona go past.','Frank Rye-kard turns it again.','Zinedine Zee-dahn.','Then Pep Gwar-dee-ola. Barcelona lead for five years.','And today? Barcelona, just.']),
'2027-01-03-uefa-top-ten':dict(kind='race',title='The top 10 of Europe, year by year since 1976',caption='The top 10 of Europe, year by year since 1976. Which team was the best of all? 👇 #ChampionsLeague #footballhistory',acts=[
 (None,'Every club in Europe. Fifty years. Who was the best?',4.6,None),
 ('1976-12-20','Liverpool start on top. And they stay there for ten years!',6.5,['LIVERPOOL','Bob Paisley']),
 ('1986-12-29','Then Everton. Yes, Everton!',3.4,['EVERTON','Howard Kendall']),
 ('1987-10-05','Liverpool again, with Kenny Dalglish.',4,['LIVERPOOL','Kenny Dalglish']),
 ('1991-04-22',"George Graham's Arsenal.",3.2,['ARSENAL','George Graham']),
 ('1992-09-28',"Fabio Capello's Milan.",3.2,['MILAN','Fabio Capello']),
 ('1993-07-05','And then Alex Ferguson. Ten years at the top.',6.5,['MANCHESTER UNITED','Alex Ferguson']),
 ('2004-02-23',"Arsene Wenger's Invincibles.",3.2,['ARSENAL','Arsène Wenger']),
 ('2005-01-10',"Mourinho's Chelsea.",3.4,['CHELSEA','José Mourinho']),
 ('2007-10-08','Ferguson again.',3.2,['MANCHESTER UNITED','Alex Ferguson']),
 ('2010-02-08',"Pep Guardiola's Barcelona.",4,['BARCELONA','Pep Guardiola']),
 ('2014-05-12','Then Madrid and Barcelona take turns.',5.4,['REAL MADRID','Carlo Ancelotti']),
 ('2019-10-07',"Klopp's Liverpool.",3,['LIVERPOOL','Jürgen Klopp']),
 ('2021-03-08','Guardiola again, now with Manchester City.',4.4,['MANCHESTER CITY','Pep Guardiola']),
 ('2024-12-23',"Arne Slot's Liverpool.",3,['LIVERPOOL','Arne Slot']),
 ('2025-10-06','And right now? Arsenal.',4,['ARSENAL','Mikel Arteta']),
 (None,'Which one was the best of all?',3.4,None)],t=["Arsenn Venger's Invincibles.","Pep Gwar-dee-ola's Barcelona."]),
# kind 'duel' with exact=True, or 'trio' (three clubs): the picture follows the half-year averages themselves, short spells included
'2027-01-04-milan-or-inter':dict(kind='duel',exact=True,facts=[dict(values=[],what='Milan and Inter share the San Siro; their joint new stadium is planned for later',source='https://www.acmilan.com/en/news/articles/news_club_2/2026-10-29/ac-milan-and-fc-internazionale-milano-unveil-generali-stadium-a-new-home-for-the-fans-a-new-landmark-for-milano ; https://www.inter.it/en/news/inter-ac-milan-complete-the-acquisition-of-the-san-siro-great-urban')],a='Milan',b='Inter',type='one city, a stadium',title='Milan or Inter: who rules Milan?',caption='One city. One stadium. 50 years. Who rules Milan? Send this to a Milan fan 👇 #ACMilan #Inter',acts=[
 (None,'Milan or Inter? One city, one stadium, fifty years.',4.8,None),
 ('1976-12-20','Inter start on top.',3,['INTER','on top at the start']),
 ('1988-01-04','Nineteen eighty-eight. Arrigo Sacchi takes Milan past them.',4.8,['ARRIGO SACCHI','Milan go past, January 1988']),
 ('1988-12-26','Giovanni Trapattoni answers for Inter. For eight months.',4.8,['GIOVANNI TRAPATTONI','Inter go past, December 1988']),
 ('1989-08-28','Then Sacchi again. This time, Milan lead for more than seven years!',5.4,['SACCHI AGAIN','Milan go past, 1989']),
 ('1997-04-07','After that, it goes back and forth.',3.8,['BACK AND FORTH','1997 to 2006']),
 ('2007-01-01','Two thousand and seven. Roberto Mancini. Inter lead for four years.',5,['ROBERTO MANCINI','Inter go past, 2007']),
 ('2011-07-04','Massimiliano Allegri brings Milan back.',4,['MASSIMILIANO ALLEGRI','Milan go past, 2011']),
 ('2017-02-20','But in twenty seventeen, Inter go past again. And they never give it back.',5.6,['INTER','go past, 2017, and stay there']),
 ('now','And today? Still Inter.',3.6,None),(None,'Send this to a Milan fan.',3.4,None)],t=['Arrigo Sahkee takes Milan past them.','Massimiliano Allegree brings Milan back.']),
'2027-01-04-ajax-psv-feyenoord':dict(kind='trio',facts=[dict(values=['1988'],what='PSV won the 1988 European Cup final against Benfica on penalties (the match is not in our archive)',source='https://en.wikipedia.org/wiki/1988_European_Cup_final ; https://www.vi.nl/nieuws/miraculeuze-europa-cuptriomf-van-psv-in-tien-beelden'),dict(values=['1995'],what='Ajax 1-0 Milan, 24 May 1995, coach Louis van Gaal',source='web/matches/clubs, web/coach-data')],clubs=['Ajax','PSV','Feyenoord'],type='three rivals, one crown',title='Ajax, PSV or Feyenoord: Peter Bosz did it twice',caption='Ajax, PSV or Feyenoord? Peter Bosz took Ajax to the top, then PSV. Send this to a Feyenoord fan 👇 #Ajax #PSV #Feyenoord',acts=[
 (None,'Eye-ax, P S V or Fay-en-ord? Three rivals, one crown.',4.8,None),
 ('1976-12-20','Fay-en-ord start on top. It does not last.',4,['FEYENOORD','on top at the start',2]),
 ('1977-03-07','Eye-ax take the crown, for most of eight years.',4.2,['AJAX','take the crown, 1977',0]),
 ('1985-08-19','Then P S V. In eighty-eight, they even win the European Cup.',5.2,['PSV','European champions in 1988',1]),
 ('1992-01-27','Louis van Gaal. Eye-ax win it too, in ninety-five.',4.8,['LOUIS VAN GAAL','Ajax, European champions in 1995',0]),
 ('1999-10-25','Eric Gerets puts P S V back on top.',4,['ERIC GERETS','PSV back on top, 1999',1]),
 ('2010-03-29','Twenty ten. Eye-ax again, with Martin Yoll.',4.2,['MARTIN JOL','Ajax back on top, 2010',0]),
 ('2016-11-21','Twenty sixteen. Peter Bosz takes Eye-ax to the top.',4.6,['PETER BOSZ','Ajax on top, 2016',0]),
 ('2023-07-17','Twenty twenty-three. Peter Bosz again. But now with P S V!',5.2,['PETER BOSZ AGAIN','now with PSV, 2023',1]),
 ('now','And today? Still P S V.',3.4,None),(None,'And Fay-en-ord? Since nineteen seventy-seven, never more than a few months on top.',4.4,None),(None,'Send this to a Fay-en-ord fan.',3.2,None)],t=['Twenty sixteen. Peter Boss takes Eye-ax to the top.','Eric Gay-rets puts P S V back on top.','Louis van Hahl. Eye-ax win it too, in ninety-five.']),
'2027-01-05-celtic-or-rangers':dict(kind='duel',exact=True,type='rivalry, one knitted scarf',a='Celtic',b='Rangers',title='Celtic or Rangers: fifty years in one scarf',caption='50 years of Celtic v Rangers, knitted into one scarf. What colour is the next row? 👇 #OldFirm #Celtic #Rangers',
 # the derby of 3 Jan is before the post: after it run `data` again and, if Rangers lead, use "And today? Rangers!" (recorded) with the other end card
 facts=[dict(values=['2012'],what='Rangers started again in the fourth tier in July 2012',source='https://www.fourfourtwo.com/news/rangers-newco-voted-fourth-tier ; https://news.stv.tv/feature/how-rangers-climbed-back-to-the-summit-of-scottish-football'),dict(values=[],what='Rangers champions nine times in a row, 1988-89 to 1996-97',source='league tables counted from web/matches/clubs ; https://footballhistory.org/club/rangers.html'),dict(values=['2001'],what="Martin O'Neill, Celtic manager from June 2000 to 2005",source='https://thecelticstar.com/?p=168899 ; https://www.irishnews.com/sport/soccer/martin-oneill-celtic-return-from-gaelic-football-beginnings-to-european-glory-and-hoops-success-UDHXXPUS2NHRPAJDN3ZKCLKMZY/')],acts=[
 (None,'Seltic or Rangers? Fifty years, knitted into one scarf.',5,None),
 ('1976-12-20','The colour is the club on top.',3.2,None),
 ('1979-09-03','Seltic own the eighties.',3.8,['CELTIC','go past in 1979, for nine years']),
 ('1988-10-24','Then it all turns blue. Rangers win nine titles in a row!',5.6,['RANGERS','go past in 1988, for nine years']),
 ('2001-02-12',"Two thousand and one. Martin O'Neill brings the green back.",5,['MARTIN O’NEILL','Celtic go past, 2001']),
 ('2007-10-22','Then it goes back and forth.',3.6,['BACK AND FORTH','2007 to 2011']),
 ('2012-07-16','Twenty twelve. Rangers have to start again, in the fourth tier.',5.2,['RANGERS','start again in the fourth tier, 2012']),
 ('2020-10-12','Twenty twenty. Steven Gerrard. Rangers are back on top!',5,['STEVEN GERRARD','Rangers go past, 2020'],2),
 ('2022-11-14','Ange Postecoglou turns it green again.',4.2,['ANGE POSTECOGLOU','Celtic go past, 2022'],2.6),
 ('now','And today? Seltic.',3.6,None),(None,'What colour is the next row? Send this to a friend in Glasgow.',5,None)],t=['And today? Rangers!','And today? Seltic, by a hair.','Ange Posta-cog-loo turns it green again.']),
'2027-01-05-boca-or-river':dict(kind='duel',exact=True,type='rivalry, a ball on a pitch',a='Boca Juniors',b='River Plate',title='Boca or River: the lead changed more than thirty times',caption='Boca or River? Since 1976 the lead has changed more than 30 times. Who turns it next? 👇 #Boca #RiverPlate #Superclasico',
 facts=[dict(values=['30'],what='changes of the lead since Dec 1976 in the half-year average (31)',source='videos/acts.py'),dict(values=['1981'],what='Diego Maradona played for Boca when they won the 1981 Metropolitano',source='https://espndeportes.espn.com/futbol/argentina/nota/_/id/7806773/diego-maradona-murio-muerte-1981-campeon-boca-nivel-local ; https://www.airedesantafe.com.ar/deportes/diego-maradona-y-su-unico-titulo-boca-juniors-su-consagracion-el-metropolitano-81-n167478/amp (title)'),dict(values=['1998'],what='Carlos Bianchi took over Boca in mid-1998',source='https://espndeportes.espn.com/futbol/argentina/nota/_/id/12259909/boca-juniors-efermeride-llegada-carlos-bianchi-virrey ; https://www.elgrafico.com.ar/articulo/hemeroteca/69660/boca-campeon-apertura-1998-el-comienzo-de-la-era-dorada'),dict(values=['2011'],what='River relegated on 26 June 2011, for the first time',source='https://www.aljazeera.com/amp/sports/2011/6/26/river-plate-relegated-for-first-time ; https://www.rte.ie/sport/soccer/2011/0626/281566-riverplate/'),dict(values=['3','1','2018'],what='River 3-1 Boca after extra time, second leg of the Libertadores final, Madrid, 9 Dec 2018',source='web/matches/clubs ; https://inside.fifa.com/news/3010072')],acts=[
 (None,'Boca or River? In fifty years, the lead has changed more than thirty times.',5.6,None),
 ('1976-12-20','Watch the ball. It rolls towards the weaker side.',4.2,None),
 ('1981-11-30','Nineteen eighty-one. Boca win the title, with Diego Maradona.',5.2,['DIEGO MARADONA','Metropolitano champion with Boca, 1981'],2),
 ('1984-05-14','Then River take over, for seven years.',4.2,['RIVER PLATE','go past in 1984, for seven years']),
 ('1991-05-13','The nineties start back and forth.',4,['BACK AND FORTH','eight changes, 1991 to 1993']),
 ('1998-10-05','Carlos Bianchi arrives. Boca lead for three years.',5,['CARLOS BIANCHI','Boca go past, 1998'],1.6),
 ('2011-06-27','Twenty eleven. River go down, for the first time ever.',5,['RIVER PLATE','relegated, June 2011'],2.4),
 ('2018-12-10','Twenty eighteen. River beat Boca in the final of the Libertadores.',5.4,['RIVER 3-1 BOCA','Libertadores final in Madrid, 2018']),
 ('2021-07-26','Twenty twenty-one. River go past, and stay there.',4.6,['RIVER PLATE','go past, 2021']),
 ('now','And today? Still River.',3.6,None),(None,'Who turns it next? Send this to a Boca fan.',4.2,None)],t=['Then Carlos Bee-an-kee. Boca lead for three years.','Twenty eighteen. River beat Boca in the Libertadores final.']),
'2027-01-05-besiktas-trabzonspor':dict(kind='duel',exact=True,type='rivalry, a ship on a map',a='Beşiktaş',b='Trabzonspor',title='Beşiktaş or Trabzonspor: one coach turned it for both',caption='Beşiktaş or Trabzonspor? 17 lead changes since 1976 on our half-year average. Send this to a friend in Trabzon 👇 #Besiktas #Trabzonspor #SuperLig',
 facts=[dict(values=['17'],what='changes of the lead since Dec 1976 in the half-year average',source='videos/acts.py'),dict(values=['1984'],what='Trabzonspor: first title 1975-76, sixth title 1983-84, so six titles in nine seasons',source='https://en.wikipedia.org/wiki/History_of_Trabzonspor ; https://www.dailysabah.com/sports/football/trabzonspor-wins-turkish-super-lig-title-after-38-year-hiatus'),dict(values=['1990','1992'],what='Gordon Milne, three Beşiktaş titles in a row',source='https://uefa.com/uefachampionsleague/news/025a-0eaae383a37b-27097f5c9891-1000--besiktas-back-to-winning-ways ; https://thesefootballtimes.co/2016/03/27/besiktas-istanbuls-third-club-but-constantinoples-first/ ; tables from web/matches/clubs'),dict(values=['2003'],what='Beşiktaş champions in their centenary season with Mircea Lucescu',source='the same two pages'),dict(values=['1995','2011','2016','2017'],what='Şenol Güneş: Trabzonspor coach 1993-97 and 2009-13, Beşiktaş coach 2015-19, champions 2016 and 2017',source='https://en.wikipedia.org/wiki/Şenol_Güneş ; web/coach-data ; tables from web/matches/clubs'),dict(values=['2022','38'],what='Trabzonspor champions on 30 April 2022 with Abdullah Avcı, 38 years after 1984',source='https://www.dailysabah.com/sports/football/trabzonspor-wins-turkish-super-lig-title-after-38-year-hiatus ; https://en.wikipedia.org/wiki/History_of_Trabzonspor')],acts=[
 (None,'Beshiktash or Trabzonspor? The lead has changed seventeen times.',5.2,None),
 ('1976-12-20','Trabzonspor start on top. Six titles in nine seasons!',4.8,['TRABZONSPOR','six titles in nine seasons, to 1984']),
 ('1985-03-18','Nineteen eighty-five. Beshiktash go past, for ten years.',4.8,['BEŞİKTAŞ','go past in 1985, for ten years']),
 ('1992-05-18','Gordon Milne wins three titles in a row.',4,['GORDON MILNE','Beşiktaş champions, 1990 to 1992'],2),
 ('1995-08-28','Then Shenol Gunesh. Trabzonspor go past.',4.4,['ŞENOL GÜNEŞ','Trabzonspor go past, 1995'],1.6),
 ('2003-05-26','Two thousand and three. Beshiktash are champions, in their centenary season.',5.4,['MIRCEA LUCESCU','Beşiktaş champions, 2003'],2),
 ('2011-01-24','Twenty eleven. Gunesh is back, and Trabzonspor go past again.',5,['GÜNEŞ IS BACK','Trabzonspor go past, 2011'],1.8),
 ('2017-05-29','Then he joins Beshiktash. And wins two titles in a row!',5,['GÜNEŞ, NOW AT BEŞİKTAŞ','champions in 2016 and 2017'],2),
 ('2022-05-02','Twenty twenty-two. Trabzonspor are champions, after thirty-eight years!',5.2,['ABDULLAH AVCI','Trabzonspor champions, 2022'],2),
 ('now','And today? Beshiktash, just.',3.8,None),(None,'Who turns it next? Send this to a friend in Trabzon.',4.6,None)],t=['Then Shenol Goonesh. Trabzonspor go past.','Twenty eleven. Goonesh is back, and Trabzonspor go past again.','Beshiktash or Trab-zon-spor? The lead has changed seventeen times.','And today? Trabzonspor, just.']),
'2027-01-06-bayern-dortmund':dict(kind='duel',exact=True,type='rivalry, two cars on a motorway',a='Bayern München',b='Borussia Dortmund',title='Bayern or Dortmund: one coach won the Champions League with both',caption='Bayern or Dortmund? One coach won the Champions League with both. Send this to a Dortmund fan 👇 #Bayern #BVB #DerKlassiker',
 facts=[dict(values=['1992','1998'],what='Ottmar Hitzfeld: Dortmund coach 1 July 1991 to 30 June 1997, Bayern coach from 1 July 1998',source='https://en.wikipedia.org/wiki/Ottmar_Hitzfeld ; https://www.bundesliga.com/en/bundesliga/news/ottmar-hitzfeld-legendary-coach-bayern-munich-borussia-dortmund-switzerland-25107'),dict(values=['1995','1996','2011','2012'],what='Dortmund champions',source='tables from web/matches/clubs ; the two pages above (1995, 1996)'),dict(values=['3','1','1997'],what='Dortmund 3-1 Juventus, 28 May 1997, Olympiastadion, Munich',source='web/matches/clubs ; https://www.bvb.de/eng/News/Overview/28-May-1997-Borussia-win-the-UEFA-Champions-League'),dict(values=['2001'],what='Bayern won the 2001 final against Valencia on penalties, coach Hitzfeld',source='the two Hitzfeld pages above'),dict(values=['2','1','2013'],what='Bayern 2-1 Dortmund, Champions League final, 25 May 2013',source='web/matches/clubs'),dict(values=['1997'],what='Bayern ahead at the end of every week since April 1997 (weekly rating, not only the average)',source='hist.weekly')],acts=[
 (None,'Bayern or Dortmund? One coach won the Champions League with both.',5.4,None),
 ('1976-12-20','Bayern start on top, and stay there for fifteen years.',4.8,['BAYERN MUNICH','on top for fifteen years']),
 ('1992-02-10','Nineteen ninety-two. Ottmar Hitzfeld takes Dortmund past them.',5,['OTTMAR HITZFELD','Dortmund go past, 1992'],1.6),
 ('1996-05-20','Back and forth. Then Dortmund win the title, twice in a row.',5,['BORUSSIA DORTMUND','champions in 1995 and 1996'],1.8),
 ('1997-05-26','Ninety-seven. Dortmund win the Champions League. In Munich!',5,['DORTMUND 3-1 JUVENTUS','Champions League final in Munich, 1997'],2.2),
 ('1998-07-06','A year later, Hitzfeld is the coach of Bayern.',4.2,['HITZFELD CHANGES SIDES','Bayern coach from July 1998'],1.4),
 ('2001-05-28','And in two thousand and one, he wins it with them, too.',4.8,['HITZFELD AGAIN','Bayern win the Champions League, 2001'],1.8),
 ('2012-05-07','Jurgen Klopp wins two titles for Dortmund. But Bayern stay ahead.',5.4,['JÜRGEN KLOPP','Dortmund champions, 2011 and 2012'],2.2),
 ('2013-05-27','Twenty thirteen. The Champions League final. Bayern beat Dortmund.',5.2,['BAYERN 2-1 DORTMUND','Champions League final, 2013'],2),
 ('now','And today? Bayern. Every week since nineteen ninety-seven.',4.8,None),(None,'When do Dortmund go past again? Send this to a Dortmund fan.',5,None)],t=['Bayern or Dort-moond? One coach won the Champions League with both.','Nineteen ninety-two. Ott-mar Hits-feld takes Dortmund past them.']),
}
VOICE={'Then Shenol Gunesh. Trabzonspor go past.':'Then Shenol Goonesh. Trabzonspor go past.','Twenty eleven. Gunesh is back, and Trabzonspor go past again.':'Twenty eleven. Goonesh is back, and Trabzonspor go past again.','Nineteen ninety-two. Ottmar Hitzfeld takes Dortmund past them.':'Nineteen ninety-two. Ott-mar Hits-feld takes Dortmund past them.','Ange Postecoglou turns it green again.':'Ange Posta-cog-loo turns it green again.','Twenty sixteen. Peter Bosz takes Eye-ax to the top.':'Twenty sixteen. Peter Boss takes Eye-ax to the top.','Twenty twenty-three. Peter Bosz again. But now with P S V!':'Twenty twenty-three. Peter Boss again. But now with P S V!','Eric Gerets puts P S V back on top.':'Eric Gay-rets puts P S V back on top.',
 'Real Madrid or Barcelona? Fifty years, coach by coach.':'Barcelona or Real Madrid? Fifty years, coach by coach.','Guardiola again, now with Manchester City.':'Then Pep Guardiola returns, with Manchester City.',"Arne Slot's Liverpool.":'Then Arne Slot brings Liverpool back.',
 'Zinedine Zidane.':'Zinedine Zee-dahn.','Then Johan Cruyff. Barcelona go past.':'Then Johan Croyf. Barcelona go past.',"Then Okan Buruk goes past Mourinho's Fenerbahche.":'Then Okan Booroock goes past Mourinho.'}
SHORT={'Manchester United':'MANCHESTER UNITED','Manchester City':'MANCHESTER CITY','Arsenal FC':'ARSENAL','FC Barcelona':'BARCELONA'}
def key(s): return re.sub(r'\s+',' ',s)
if __name__=='__main__' and sys.argv[1]=='words':
    for k,f in F.items():
        if sys.argv[2:] and k not in sys.argv[2:]: continue
        (H/k).mkdir(exist_ok=True);p=H/k/'script.json';d=json.load(open(p)) if p.exists() else {}
        d.update(title=f['title'],type=f.get('type') or ('coach duel' if f['kind']=='duel' else 'top ten race'),voice='aiden',caption=f['caption'],lines=[{'dur':60}],narr=[[i*6+.1,a[1]] for i,a in enumerate(f['acts'])],**{'try':f['t']});json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
if __name__=='__main__' and sys.argv[1]=='data':
    import subprocess;from hist import *;from narrate import key as vk;only=sys.argv[2:]
    for k,f in F.items():
        if only and k not in only: continue
        s=json.load(open(H/k/'script.json'));say=lambda x:VOICE.get(x,x);t=.1;T=[]
        for a in f['acts']:
            fl=H/k/'voice'/f'{vk(say(a[1]))}.flac';d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(fl)],capture_output=True,text=True).stdout) if fl.exists() else len(a[1])*.068+.5
            T.append(round(t,2));t+=max(a[2],d+.45)
        end=round(t+.5,1);K=[];C=[]
        for (w,_,_,c,*o),x in zip(f['acts'],T):   # a fifth value = seconds the film rests on this week (.6 by default)
            if w: K+=[[x,NOW if w=='now' else wk(w)]]+([] if w=='now' else [[round(x+(o[0] if o else .6),2),wk(w)]])
            if c: C.append([x,*c])
        D=dict(key=K,cards=C,end=T[-1],now=next((x for a,x in zip(f['acts'],T) if a[0]=='now'),None),asof=ASOF)
        if f['kind']=='duel':
            A,B=weekly(ID[f['a']][0],NOW),weekly(ID[f['b']][0],NOW);W0=list(range(51,NOW+1));g=[A[w]-B[w] if w in A and w in B else None for w in W0]  # None: a club without a rating (Rangers in the lower divisions); the other one is on top
            av=lambda q:sum(q)/len(q);sm=[av([v for v in g[max(0,i-13):i+14] if v is not None]) if g[i] is not None else (400 if W0[i] in A else -400) for i in range(len(g))];sm[-1]=g[-1]
            r=[]
            for i,v in enumerate(sm):
                if r and r[-1][0]==(v<=0): r[-1][2]=i
                else: r.append([v<=0,i,i])
            m=[]
            for q,i,j in r:
                if m and ((j-i<25 and not f.get('exact')) or m[-1][0]==q): m[-1][2]=j
                else: m.append([q,i,j])
            D.update(steps=[[W0[i],round(sm[i],1),*(round(z[W0[i]],1) if W0[i] in z else None for z in(A,B))] for i in sorted({*range(0,len(W0),1 if f.get('exact') else 3),len(W0)-1})],reigns=[[int(q),W0[i],W0[j]] for q,i,j in m],a=f['a'],b=f['b'],rate=[int(A[NOW]+.5),int(B[NOW]+.5)])
            # every "go past" act is moved to the exact week in which the lead changes; none within 8 weeks = a wrong story
            ch=[W0[i] for _,i,_ in m];n=0
            for a,x in zip(f['acts'],T):
                if a[3] and 'go past' in ' '.join(a[3]).lower():
                    c=min(ch,key=lambda c:abs(c-wk(a[0])));assert abs(c-wk(a[0]))<=8,(k,a[0],[iso(z) for z in ch])
                    for z in K:
                        if z[1]==wk(a[0]): z[1]=c
        elif f['kind']=='trio':
            R=[weekly(ID[n][0],NOW) for n in f['clubs']];W0=list(range(51,NOW+1));Z=[]
            for i,w in enumerate(W0): q=W0[max(0,i-13):i+14];Z.append([w]+[round(r[NOW] if w==NOW else sum(r[y] for y in q)/len(q),2) for r in R])
            top=[max(range(3),key=lambda j:z[j+1]) for z in Z];m=[]
            for w,q in zip(W0,top):
                if m and m[-1][0]==q: m[-1][2]=w
                else: m.append([q,w,w])
            for a in f['acts']:
                if a[3]: assert any(q==a[3][2] and u==wk(a[0]) for q,u,_ in m),(k,a[0],a[3][0])
            C=[c[:3] for c in C];D.update(cards=C,steps=Z,reigns=m,rate=[int(r[NOW]+.5) for r in R])
            for q in range(3): z=[v-u+1 for c,u,v in m if c==q];print('  ',f['clubs'][q],'on top',len(z),'times,',sum(z),'weeks, longest',max(z))
        else:
            # half-year steps: at each step the rows glide to their places and then rest, so that names can be read
            K.append([round(T[-1]-.6,2),NOW]);D['key']=K
            U=set(re.search(r"uefa:'(albania[^']+)'",open(W/'global.js').read())[1].split());R={r[0]:weekly(r[0],NOW) for r in ROWS if r[2] in U and r[3]>=1800};nm={r[0]:r[1] for r in ROWS};N=[];S=[]
            fix=sorted({z[1] for z in K});G=[]
            for u,v in zip(fix,fix[1:]): n=max(1,round((v-u)/26));G+=[round(u+(v-u)*q/n) for q in range(n)]
            G.append(NOW);cn=json.load(open(W/'coach-data/index.json'))['names'].__getitem__
            sp={}
            def coach(cid,w):
                if nm[cid]=='Chelsea' and '2004-07'<=iso(w)<'2007-09-20': return 'José Mourinho'      # no coach in the archive for these matches
                if nm[cid]=='Ajax' and '1991-10'<=iso(w)<'1997-06': return 'Louis van Gaal'  # the same
                if cid not in sp:
                    mt=json.load(open(W/f'matches/clubs/{cid}.json'));sp[cid]=[(mt[int(i)][0],c) for i,c in sorted(json.load(open(W/f'coach-data/teams/{cid}.json')).items(),key=lambda z:int(z[0]))]
                z=[c for d,c in sp[cid] if iso(w-14)<=d<=iso(w+3)];return cn(z[-1]) if z else ''
            for w in G:
                v=[]
                for i,d in R.items():
                    if w in d: q=[d[x] for x in range(max(51,w-6),min(NOW,w+6)+1) if x in d];v.append((d[w] if w==NOW else sum(q)/len(q),i))
                v=sorted(v,reverse=True)[:12]
                for a in f['acts']:
                    if a[3] and a[0]!='now' and wk(a[0])==w: assert SHORT.get(nm[v[0][1]],nm[v[0][1]].upper())==a[3][0],(a[0],nm[v[0][1]])
                for _,i in v:
                    if i not in N: N.append(i)
                S.append([w,[[N.index(i),round(x,1)] for x,i in v],coach(v[0][1],w)])
            D.update(names=[nm[i] for i in N],steps=S);last=None
            for w,v,c in S:
                if (v[0][0],c)!=last: print('  ',iso(w)[:7],D['names'][v[0][0]],'|',c)
                last=(v[0][0],c)
        json.dump({'data':D},open(H/k/'data.json','w'),ensure_ascii=False)
        s['lines']=[{'dur':end}];s['narr']=[[x,say(a[1])] for a,x in zip(f['acts'],T)];s.pop('try',None);s['stills']=[f'{x:.2f}' for x in sorted({round(y+1.6,2) for y in T}|{.3})]
        s['cues']=[['impact' if 'past' in ' '.join(c[1:]).lower() or f['kind']!='duel' else 'whoosh',c[0],.8] for c in C];s['music']=[49,58.27,55,43.65];s['counts']=s['anyRating']=True;s['allow']=[ASOF.split()[0],'1976','2026','2013','2015','1995','1988']
        s['facts']=[dict(values=[str(y) for y in range(1976,2028)]+[f'{v:,}' for v in D.get('rate',[])]+['10','50'],what='weekly ratings, smoothed over half a year (duels) or a quarter (top ten); coach in charge at each change of the lead',source='hist.py, web/coach-data; videos/acts.py')]+f.get('facts',[])
        json.dump(s,open(H/k/'script.json','w'),ensure_ascii=False,indent=1);print(k,end,'s',T)
