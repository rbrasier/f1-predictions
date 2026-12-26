import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { db } from '../../db/database';
import { RaceEmailService } from '../../services/raceEmailService';

// race_results is keyed by season_year + round_number. The post-race email job
// used to look results up by a race_id column that doesn't exist, which made
// every scheduled run fail with "column race_id does not exist".
const TEST_YEAR = 2999;
const TEST_ROUND = 1;

describe('RaceEmailService.getRaceResults', () => {
  const service = new RaceEmailService();

  beforeAll(async () => {
    await db.query('DELETE FROM race_results WHERE season_year = $1', [TEST_YEAR]);
    await db.query(
      `INSERT INTO race_results (season_year, round_number, pole_position_driver_api_id, podium_first_driver_api_id)
       VALUES ($1, $2, $3, $4)`,
      [TEST_YEAR, TEST_ROUND, 'norris', 'piastri']
    );
  });

  afterAll(async () => {
    await db.query('DELETE FROM race_results WHERE season_year = $1', [TEST_YEAR]);
  });

  it('finds results by season year and round number', async () => {
    const results = await service.getRaceResults(TEST_YEAR, TEST_ROUND);
    expect(results).not.toBeNull();
    expect(results.season_year).toBe(TEST_YEAR);
    expect(results.round_number).toBe(TEST_ROUND);
    expect(results.pole_position_driver_api_id).toBe('norris');
    expect(results.podium_first_driver_api_id).toBe('piastri');
  });

  it('returns null when the race has no results yet', async () => {
    const results = await service.getRaceResults(TEST_YEAR, TEST_ROUND + 1);
    expect(results).toBeNull();
  });

  it('lets sendPostRaceEmailsToAll skip cleanly when results are missing', async () => {
    await expect(service.sendPostRaceEmailsToAll(TEST_YEAR, TEST_ROUND + 1))
      .resolves.toEqual({ sent: 0, failed: 0 });
  });
});
