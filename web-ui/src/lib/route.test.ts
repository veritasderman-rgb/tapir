import { describe, it, expect } from 'vitest';
import { AppMode } from '@tapir/core';
import { parseLocation, buildPath, type Route } from './route';

describe('parseLocation', () => {
  it('prázdný hash → rozcestník', () => {
    expect(parseLocation('')).toEqual({ screen: 'hub' });
    expect(parseLocation('#/')).toEqual({ screen: 'hub' });
  });

  it('mapuje slugy na režimy', () => {
    expect(parseLocation('#/sandbox').screen).toBe(AppMode.Expert);
    expect(parseLocation('#/ucitel').screen).toBe(AppMode.Instructor);
    expect(parseLocation('#/prirucka').screen).toBe(AppMode.Handbook);
    expect(parseLocation('#/hra/osacka').screen).toBe(AppMode.OsackaHorecka);
    expect(parseLocation('#/hra/oyster-bay').screen).toBe(AppMode.TyfovaMary);
    expect(parseLocation('#/hra/krizovy-stab').screen).toBe(AppMode.CrisisStaff);
  });

  it('neznámý slug → rozcestník', () => {
    expect(parseLocation('#/neexistuje').screen).toBe('hub');
  });

  it('admin route', () => {
    expect(parseLocation('#/admin').screen).toBe('admin');
    expect(buildPath({ screen: 'admin' })).toBe('/admin');
  });

  it('čte ?s= z hashe', () => {
    const r = parseLocation('#/hra/krizovy-stab?s=ABC');
    expect(r.screen).toBe(AppMode.CrisisStaff);
    expect(r.scenarioParam).toBe('ABC');
  });

  it('rozpozná legacy #game= a označí legacy', () => {
    const r = parseLocation('#game=XYZ');
    expect(r).toEqual({ screen: AppMode.CrisisStaff, scenarioParam: 'XYZ', legacy: true });
  });

  it('rozpozná legacy ?game= ze search (bez hash route)', () => {
    const r = parseLocation('', '?game=XYZ');
    expect(r.screen).toBe(AppMode.CrisisStaff);
    expect(r.scenarioParam).toBe('XYZ');
    expect(r.legacy).toBe(true);
  });

  it('explicitní hash route má přednost před legacy ?game= (žádné skákání zpět)', () => {
    // Po normalizaci může v search dočasně zůstat ?game=; návrat na rozcestník
    // ani jiná hash route se kvůli němu nesmí vracet do hry.
    expect(parseLocation('#/', '?game=XYZ').screen).toBe('hub');
    expect(parseLocation('#/hra/osacka', '?game=XYZ').screen).toBe(AppMode.OsackaHorecka);
    expect(parseLocation('#/sandbox', '?game=XYZ').screen).toBe(AppMode.Expert);
  });
});

describe('buildPath ↔ parseLocation round-trip', () => {
  it('hub', () => {
    expect(buildPath({ screen: 'hub' })).toBe('/');
  });

  it('zachová base64 scénář se znaky +, /, = (URL kódování)', () => {
    const scenarioParam = 'aGVsbG8+d29ybGQ/Zm9v==';
    const route: Route = { screen: AppMode.CrisisStaff, scenarioParam };
    const path = buildPath(route);
    // Round-trip: z buildPath zpět přes parseLocation musí vyjít stejný base64.
    const parsed = parseLocation('#' + path);
    expect(parsed.screen).toBe(AppMode.CrisisStaff);
    expect(parsed.scenarioParam).toBe(scenarioParam);
  });

  it('staré odkazy s místností a žebříčkem nezpůsobí chybu', () => {
    expect(parseLocation('#/hra/osacka?room=TAPIR-7Q2K')).toEqual({
      screen: AppMode.OsackaHorecka,
      scenarioParam: undefined,
    });
    expect(parseLocation('#/vysledky/TAPIR-7Q2K')).toEqual({ screen: 'hub' });
  });
});
