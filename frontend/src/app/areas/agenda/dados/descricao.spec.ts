import { textoDaDescricao } from './descricao';

describe('descrição vinda do Google', () => {
  it('deixa como está o texto sem HTML, mesmo com "<" e quebras de linha', () => {
    const texto = 'Meta: a < b e c > d\nFalar com <ana@example.com>';

    expect(textoDaDescricao(texto)).toBe(texto);
  });

  it('transforma o HTML em texto, com as quebras e o endereço dos links', () => {
    const html =
      '<p>Pauta &amp; notas</p><ul><li>Um</li><li><b>Dois</b></li></ul>Ver <a href="https://example.com/a">o documento</a><br>fim';

    expect(textoDaDescricao(html)).toBe(
      'Pauta & notas\nUm\nDois\nVer o documento (https://example.com/a)\nfim',
    );
  });

  it('mantém a linha em branco escrita com <br>, sem criar outra entre blocos', () => {
    expect(textoDaDescricao('Um<br><br>Dois')).toBe('Um\n\nDois');
    expect(textoDaDescricao('Um<br><br><p>Dois</p>')).toBe('Um\n\nDois');
    expect(textoDaDescricao('<div>Um<br></div><div>Dois</div>')).toBe('Um\nDois');
  });

  it('não deixa marcação nem conteúdo de script, por qualquer caminho', () => {
    const html = '<div>Oi<script>alert(1)</script><img src=x onerror=alert(2)></div>';

    expect(textoDaDescricao(html)).toBe('Oi');
  });

  it('sem descrição, o texto é vazio', () => {
    expect(textoDaDescricao(null)).toBe('');
  });
});
