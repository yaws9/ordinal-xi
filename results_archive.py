"""Join the historical archive with dated corrections and recent final scores."""
from pathlib import Path


def install_games(connection, historical):
    connection.read_parquet(historical).create_view('historical_input')
    root = Path(__file__).parent
    sources = [
        'club-results-update.csv', 'uefa-results-2026.csv', 'tier-two-results.csv',
        'belgium-results-update.csv', 'england-lower-results.csv', 'league-results-2026.csv',
        'libertadores-results-update.csv',
        'historical-results-backfill.csv', 'verified-current-results.csv', 'provider-results.csv',
    ]
    connection.read_csv([str(root/name) for name in sources], header=True,
                        all_varchar=True, union_by_name=True, filename=True).create_view('updates_input')
    connection.read_csv(str(root/'verified-fixture-replacements.csv'), header=True,
                        all_varchar=True).create_view('replaced_fixtures')
    connection.execute("""
        create macro canonical_club(club) as
            case when club='Sunderland (England)' then 'Sunderland Afc (England)' else club end;
        create macro canonical_name(club, team_name) as
            case when canonical_club(club)='Sunderland Afc (England)' then 'Sunderland AFC' else team_name end;
        create macro elche_first_team(club, tournament, day) as
            club='Elche Ilicitano (Spain)' and tournament='spain'
            and day between '2025-08-18' and '2025-09-21';
        create temp view historical as
            select * replace (
                case when elche_first_team(home_ident,competition,date) then 'Elche CF' else canonical_name(home_ident,home) end as home,
                case when elche_first_team(away_ident,competition,date) then 'Elche CF' else canonical_name(away_ident,away) end as away,
                case when elche_first_team(home_ident,competition,date) then 'Elche CF (Spain)' else canonical_club(home_ident) end as home_ident,
                case when elche_first_team(away_ident,competition,date) then 'Elche CF (Spain)' else canonical_club(away_ident) end as away_ident
            ) from historical_input h
            where not exists (select 1 from replaced_fixtures r where r.date=h.date::varchar
                  and r.competition=h.competition and r.home_ident=h.home_ident and r.away_ident=h.away_ident);
        create temp view updates as
            select * replace (
                canonical_name(home_ident,home) as home, canonical_name(away_ident,away) as away,
                canonical_club(home_ident) as home_ident, canonical_club(away_ident) as away_ident
            ) from updates_input;
    """)
    connection.execute("""
        create temp view raw_unsplit as
        select * from historical
        union all by name
        select u.date::date as date, u.home_ident, u.away_ident, u.home, u.away, u.home_country, u.away_country,
               u.competition, case when (starts_with(u.competition,'UEFA ') or u.competition='Copa Lib') then 'international' else 'national' end as level,
               u.gh::integer as gh, u.ga::integer as ga, coalesce(u.full_time,'F') as full_time
        from updates u
        where (ends_with(u.filename, '/historical-results-backfill.csv') or not exists (
            select 1 from replaced_fixtures r where r.date=u.date and r.competition=u.competition
              and r.home_ident=u.home_ident and r.away_ident=u.away_ident
        )) and not exists (
            select 1 from historical h where h.date=u.date::date and h.competition=u.competition
              and h.home_ident=u.home_ident and h.away_ident=u.away_ident
              and h.gh>=0 and h.ga>=0 and h.full_time in ('F','E','P')
        )
    """)
    # Archive IDs that held two clubs (tools/split_clubs.py): matched rows move to the second club.
    connection.read_csv(str(root/'club-splits.csv'), header=True, all_varchar=True).create_view('club_splits')
    connection.execute("""
        create temp view raw as
        select r.* replace (
            coalesce(s.new_home_ident, r.home_ident) as home_ident, coalesce(s.new_home, r.home) as home,
            coalesce(s.new_away_ident, r.away_ident) as away_ident, coalesce(s.new_away, r.away) as away
        ) from raw_unsplit r left join club_splits s
          on s.date::date = r.date and s.home_ident = r.home_ident and s.away_ident = r.away_ident
         and s.gh::integer = r.gh and s.ga::integer = r.ga
    """)
