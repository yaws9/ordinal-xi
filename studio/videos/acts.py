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
 ('2014-04-14','Then Madrid and Barcelona take turns.',5.4,['REAL MADRID','Carlo Ancelotti']),
 ('2019-09-09',"Klopp's Liverpool.",3,['LIVERPOOL','Jürgen Klopp']),
 ('2021-03-08','Guardiola again, now with Manchester City.',4.4,['MANCHESTER CITY','Pep Guardiola']),
 ('2024-12-23',"Arne Slot's Liverpool.",3,['LIVERPOOL','Arne Slot']),
 ('2025-10-06','And right now? Arsenal.',4,['ARSENAL','Mikel Arteta']),
 (None,'Which one was the best of all?',3.4,None)],t=["Arsenn Venger's Invincibles.","Pep Gwar-dee-ola's Barcelona."])}
VOICE={}
def key(s): return re.sub(r'\s+',' ',s)
if __name__=='__main__' and sys.argv[1]=='words':
    for k,f in F.items():
        (H/k).mkdir(exist_ok=True);p=H/k/'script.json';d=json.load(open(p)) if p.exists() else {}
        d.update(title=f['title'],type='coach duel' if f['kind']=='duel' else 'top ten race',voice='aiden',caption=f['caption'],lines=[{'dur':60}],narr=[[i*6+.1,a[1]] for i,a in enumerate(f['acts'])],**{'try':f['t']});json.dump(d,open(p,'w'),ensure_ascii=False,indent=1)
