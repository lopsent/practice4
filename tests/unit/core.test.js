'use strict';
const {
  normalizeTitle,
  validateTicketInput,
  canChangeStatus,
  filterAndSort
} = require('../../src/core');

describe('Unit-тесты ядра HelpDesk (включая регрессионные тесты дефектов)', () => {
  test('удаляет пробелы в начале и конце темы', () => {
    expect(normalizeTitle('  Ошибка принтера  ')).toBe('Ошибка принтера');
  });

  test('TDD (RED->GREEN): схлопывает повторяющиеся пробелы внутри темы', () => {
    expect(normalizeTitle('  Ошибка    принтера   HP  ')).toBe('Ошибка принтера HP');
  });

  test('отклоняет неизвестную категорию', () => {
    const errors = validateTicketInput({
      title: 'Ошибка печати', description: 'Принтер не печатает документ',
      category: 'unknown', priority: 'low'
    });
    expect(errors).toHaveProperty('category');
  });

  test('Дефект №2: отклоняет тему, состоящую только из пробелов', () => {
    const errors = validateTicketInput({
      title: '       ', description: 'Описание достаточной длины',
      category: 'hardware', priority: 'low'
    });
    expect(errors).toHaveProperty('title');
  });

  test('запрещает возвращение из закрытого статуса', () => {
    expect(canChangeStatus('resolved', 'new')).toBe(false);
  });

  test('разрешает переход из new в in_progress и resolved', () => {
    expect(canChangeStatus('new', 'in_progress')).toBe(true);
    expect(canChangeStatus('new', 'resolved')).toBe(true);
  });

  test('Дефект №3а: поиск по тексту не зависит от регистра', () => {
    const tickets = [
      { id: 1, title: 'Сбой Принтера', description: 'Не печатает', status: 'new', category: 'hardware', priority: 'low', createdAt: '2026-01-01T10:00:00Z' }
    ];
    expect(filterAndSort(tickets, { search: 'принтера' })).toHaveLength(1);
  });

  test('Дефект №3б: сортирует заявки от высокого приоритета (high) к низкому (low)', () => {
    const tickets = [
      { id: 1, title: 'Обычная', description: 'Описание 1', status: 'new', category: 'software', priority: 'low', createdAt: '2026-01-01T10:00:00Z' },
      { id: 2, title: 'Критическая', description: 'Описание 2', status: 'new', category: 'network', priority: 'high', createdAt: '2026-01-01T09:00:00Z' }
    ];
    const sorted = filterAndSort(tickets);
    expect(sorted[0].priority).toBe('high');
    expect(sorted[1].priority).toBe('low');
  });
});
