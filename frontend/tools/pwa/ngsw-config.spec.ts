import config from '../../ngsw-config.json';

describe('service worker', () => {
  it('não guarda respostas da API, que têm dados financeiros', () => {
    expect(config).not.toHaveProperty('dataGroups');
    expect(JSON.stringify(config.assetGroups)).not.toContain('/api');
  });

  it('deixa a navegação para /api ir à rede, para o login do Google chegar ao backend', () => {
    expect(config.navigationUrls).toContain('!/api/**');
  });
});
