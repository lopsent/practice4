import { TicketsPage } from '../pages/TicketsPage';

const page = new TicketsPage();

describe('HelpDesk — E2E и BDD-сценарии (Given–When–Then)', () => {
  beforeEach(() => {
    cy.request('POST', '/api/__reset');
  });

  it('показывает исходные заявки', () => {
    page.open();
    cy.get('[data-testid="page-title"]').should('contain', 'HelpDesk');
    page.items().should('have.length', 4);
    page.count().should('have.text', '4');
  });

  it('BDD Сценарий 1: Создание новой заявки и отображение её первой в списке', () => {
    // Given (Дано): открыта главная страница HelpDesk со списком из 4 заявок
    page.open();
    page.items().should('have.length', 4);

    // When (Когда): пользователь заполняет форму валидными данными с высоким приоритетом и отправляет её
    cy.get('[data-testid="title"]').type('Не работает VPN');
    cy.get('[data-testid="description"]').type('При подключении к корпоративному VPN возникает ошибка 800');
    cy.get('[data-testid="category"]').select('network');
    cy.get('[data-testid="priority"]').select('high');
    cy.get('[data-testid="submit-ticket"]').click();

    // Then (Тогда): появляется сообщение об успехе, счётчик становится 5, а новая заявка отображается первой
    cy.get('[data-testid="form-message"]').should('contain', 'Заявка №5 создана');
    page.count().should('have.text', '5');
    page.items().first().should('contain', 'Не работает VPN');
  });

  it('BDD Сценарий 2: Поиск без учёта регистра и фильтрация по категории', () => {
    // Given (Дано): открыт реестр заявок
    page.open();

    // When (Когда): пользователь выбирает категорию "network" и вводит поисковый запрос в нижнем регистре
    page.setCategory('network');
    page.searchFor('wi-fi');

    // Then (Тогда): отображаются только подходящие сетевые заявки
    page.items().each(($el) => {
      cy.wrap($el).should('contain', 'Сеть');
    });
  });

  it('BDD Сценарий 3: Перевод заявки в работу и защита от XSS при отображении текста', () => {
    // Given (Дано): пользователь создаёт заявку с высоким приоритетом, содержащую HTML-теги в теме
    page.open();
    const xssTitle = '<script>window.__xss=true</script>Тест безопасности';
    cy.get('[data-testid="title"]').type(xssTitle);
    cy.get('[data-testid="description"]').type('Проверка экранирования HTML-тегов в интерфейсе');
    cy.get('[data-testid="priority"]').select('high');
    cy.get('[data-testid="submit-ticket"]').click();

    // When (Когда): пользователь нажимает кнопку перевода заявки в работу
    page.items().first().find('button').click();

    // Then (Тогда): статус меняется на "В работе", а тег <script> отображается как обычный текст и не выполняется
    page.items().first().should('contain', 'В работе');
    page.items().first().find('.ticket-title').should('have.text', xssTitle);
    cy.window().its('__xss').should('be.undefined');
  });
});
