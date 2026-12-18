/**
 * Multi-language typed client SDK stub generator. Implements issue #743.
 */
type Doc = Record<string, unknown>;

function asArray(v: unknown): Record<string, unknown>[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null);
}
function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

const TS_RESERVED = new Set(['type','class','match','enum','interface','implements','export','default','const','let','var','function','return','if','else','for','while','switch','case','break','continue','new','this','super','extends','import','from','as','typeof','instanceof','in','of','delete','void','null','undefined','true','false','try','catch','finally','throw','async','await','yield']);
const GO_RESERVED = new Set(['type','struct','func','package','import','return','if','else','for','range','switch','case','default','break','continue','goto','fallthrough','defer','go','select','chan','map','interface','const','var','nil','true','false','iota']);
const RUST_RESERVED = new Set(['type','struct','enum','trait','impl','fn','let','mut','const','static','pub','mod','use','crate','self','super','match','if','else','for','while','loop','break','continue','return','move','ref','box','async','await','dyn','where','unsafe','extern','trait','macro_rules']);
const PY_RESERVED = new Set(['class','def','return','if','else','elif','for','while','break','continue','pass','import','from','as','try','except','finally','raise','with','lambda','yield','global','nonlocal','assert','del','in','is','not','and','or','True','False','None','type','match','case']);

function sanitizeIdent(raw: string, reserved: Set<string>, lang: 'ts'|'go'|'rust'|'python'): string {
  let id = raw.replace(/[^A-Za-z0-9_]/g, '_');
  if (/^\d/.test(id)) id = '_' + id;
  if (id === '') id = 'asset';
  const lower = id.toLowerCase();
  if (reserved.has(lower) || reserved.has(id)) {
    id = id + '_';
  }
  // language-specific casing
  if (lang === 'go' || lang === 'rust') {
    // keep as is (caller may uppercase constants)
  }
  return id;
}

export class SdkStubGenerator {
  private doc: Doc;
  private lang: string;
  constructor(doc: Doc = {}, lang = 'ts') {
    this.doc = doc ?? {};
    this.lang = lang;
  }

  /** Validate source doc; returns list of critical errors. */
  validate(): string[] {
    const errors: string[] = [];
    const currencies = asArray(this.doc.CURRENCIES);
    if (currencies.length === 0 && !this.doc.TRANSFER_SERVER && !this.doc.HORIZON_URL) {
      errors.push('no currencies or endpoints declared');
    }
    for (const c of currencies) {
      if (typeof c.code !== 'string' || c.code === '') errors.push('currency missing code');
    }
    return errors;
  }

  generate(force = false): string {
    const errors = this.validate();
    if (errors.length > 0 && !force) {
      throw new Error(`cannot generate SDK stubs: ${errors.join('; ')}`);
    }
    const currencies = asArray(this.doc.CURRENCIES);
    const orgName = str((this.doc.DOCUMENTATION as Doc | undefined)?.ORG_NAME, 'Anchor');
    const transferServer = str(this.doc.TRANSFER_SERVER);
    const transferServerSep24 = str(this.doc.TRANSFER_SERVER_SEP0024);
    const webAuth = str(this.doc.WEB_AUTH_ENDPOINT);
    const kycServer = str(this.doc.KYC_SERVER);
    const horizon = str(this.doc.HORIZON_URL);
    switch (this.lang) {
      case 'go':
        return this.generateGo(currencies, orgName, transferServer, webAuth, horizon);
      case 'rust':
        return this.generateRust(currencies, orgName, transferServer, webAuth, horizon);
      case 'python':
        return this.generatePython(currencies, orgName, transferServer, webAuth, horizon);
      default:
        return this.generateTs(currencies, orgName, transferServer, transferServerSep24, webAuth, kycServer, horizon);
    }
  }

  private generateTs(currencies: Record<string, unknown>[], orgName: string, transferServer = '', transferServerSep24 = '', webAuth = '', kycServer = '', horizon = ''): string {
    const lines: string[] = [];
    lines.push(`// Generated from stellar.toml — ${orgName}`);
    lines.push('export const anchor = {');
    lines.push(`  orgName: ${JSON.stringify(orgName)},`);
    lines.push('  currencies: [');
    for (const c of currencies) {
      const code = str(c.code);
      const ident = sanitizeIdent(code, TS_RESERVED, 'ts');
      lines.push(`    { code: ${JSON.stringify(code)}, ident: ${JSON.stringify(ident)}, issuer: ${JSON.stringify(str(c.issuer))}, contract: ${JSON.stringify(str(c.contract))} },`);
    }
    lines.push('  ],');
    lines.push(`  transferServer: ${JSON.stringify(transferServer)},`);
    lines.push(`  transferServerSep24: ${JSON.stringify(transferServerSep24)},`);
    lines.push(`  webAuthEndpoint: ${JSON.stringify(webAuth)},`);
    lines.push(`  kycServer: ${JSON.stringify(kycServer)},`);
    lines.push(`  horizonUrl: ${JSON.stringify(horizon)},`);
    lines.push('} as const;');
    lines.push('');
    lines.push('export type Anchor = typeof anchor;');
    return lines.join('\n') + '\n';
  }

  private generateGo(currencies: Record<string, unknown>[], orgName: string, transferServer = '', webAuth = '', horizon = ''): string {
    const lines: string[] = [];
    lines.push('package anchor');
    lines.push('');
    lines.push('import "fmt"');
    lines.push('');
    lines.push(`const OrgName = ${JSON.stringify(orgName)}`);
    lines.push(`const TransferServer = ${JSON.stringify(transferServer)}`);
    lines.push(`const WebAuthEndpoint = ${JSON.stringify(webAuth)}`);
    lines.push(`const HorizonURL = ${JSON.stringify(horizon)}`);
    lines.push('');
    lines.push('type Currency struct {');
    lines.push('\tCode    string');
    lines.push('\tIssuer  string');
    lines.push('\tContract string');
    lines.push('}');
    lines.push('');
    lines.push('var Currencies = []Currency{');
    for (const c of currencies) {
      lines.push(`\t{Code: ${JSON.stringify(str(c.code))}, Issuer: ${JSON.stringify(str(c.issuer))}, Contract: ${JSON.stringify(str(c.contract))}},`);
    }
    lines.push('}');
    lines.push('');
    lines.push('func (c Currency) String() string { return fmt.Sprintf("%s:%s", c.Code, c.Issuer) }');
    return lines.join('\n') + '\n';
  }

  private generateRust(currencies: Record<string, unknown>[], orgName: string, transferServer = '', webAuth = '', horizon = ''): string {
    const lines: string[] = [];
    lines.push('// Generated from stellar.toml');
    lines.push(`pub const ORG_NAME: &str = ${JSON.stringify(orgName)};`);
    lines.push(`pub const TRANSFER_SERVER: &str = ${JSON.stringify(transferServer)};`);
    lines.push(`pub const WEB_AUTH_ENDPOINT: &str = ${JSON.stringify(webAuth)};`);
    lines.push(`pub const HORIZON_URL: &str = ${JSON.stringify(horizon)};`);
    lines.push('');
    lines.push('#[derive(Debug, Clone)]');
    lines.push('pub struct Currency {');
    lines.push('    pub code: &' + "static str,");
    lines.push('    pub issuer: &' + "static str,");
    lines.push('    pub contract: &' + "static str,");
    lines.push('}');
    lines.push('');
    for (const c of currencies) {
      const ident = sanitizeIdent(str(c.code), RUST_RESERVED, 'rust').toUpperCase();
      lines.push(`pub const CURRENCY_${ident || 'ASSET'}: Currency = Currency { code: ${JSON.stringify(str(c.code))}, issuer: ${JSON.stringify(str(c.issuer))}, contract: ${JSON.stringify(str(c.contract))} };`);
    }
    return lines.join('\n') + '\n';
  }

  private generatePython(currencies: Record<string, unknown>[], orgName: string, transferServer = '', webAuth = '', horizon = ''): string {
    const lines: string[] = [];
    lines.push('from dataclasses import dataclass');
    lines.push('from typing import List');
    lines.push('');
    lines.push('@dataclass(frozen=True)');
    lines.push('class Currency:');
    lines.push('    code: str');
    lines.push('    issuer: str');
    lines.push('    contract: str');
    lines.push('');
    lines.push(`ORG_NAME: str = ${JSON.stringify(orgName)}`);
    lines.push(`TRANSFER_SERVER: str = ${JSON.stringify(transferServer)}`);
    lines.push(`WEB_AUTH_ENDPOINT: str = ${JSON.stringify(webAuth)}`);
    lines.push(`HORIZON_URL: str = ${JSON.stringify(horizon)}`);
    lines.push('');
    lines.push('CURRENCIES: List[Currency] = [');
    for (const c of currencies) {
      lines.push(`    Currency(code=${JSON.stringify(str(c.code))}, issuer=${JSON.stringify(str(c.issuer))}, contract=${JSON.stringify(str(c.contract))}),`);
    }
    lines.push(']');
    return lines.join('\n') + '\n';
  }

  static generate(doc: Doc, lang = 'ts', force = false): string {
    return new SdkStubGenerator(doc, lang).generate(force);
  }
}

export function generateSdkStubs(doc: Doc, lang = 'ts', force = false): string {
  return new SdkStubGenerator(doc, lang).generate(force);
}
