'use strict';
const { createApp } = require('../../src/app');

let server;
let base;

beforeEach(async () => {
  server = createApp({ seed: [] });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health отвечает HTTP 200', async () => {
  const response = await fetch(`${base}/api/health`);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: 'ok' });
});

test('POST /api/tickets создает корректную заявку', async () => {
  const response = await fetch(`${base}/api/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Сбой принтера',
      description: 'Принтер в аудитории не отвечает',
      category: 'hardware',
      priority: 'medium'
    })
  });
  const body = await response.json();
  expect(response.status).toBe(201);
  expect(body.ticket.id).toBe(1);
  expect(body.ticket.status).toBe('new');
});

test('POST /api/tickets отклоняет пустую тему из пробелов (HTTP 400)', async () => {
  const response = await fetch(`${base}/api/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: '      ',
      description: 'Корректное подробное описание проблемы',
      category: 'software',
      priority: 'high'
    })
  });
  expect(response.status).toBe(400);
  const body = await response.json();
  expect(body.errors).toHaveProperty('title');
});

test('GET /api/tickets фильтрует по категории и ищет без учета регистра', async () => {
  await fetch(`${base}/api/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Настройка Wi-Fi',
      description: 'Нет интернета в кабинете',
      category: 'network',
      priority: 'high'
    })
  });
  await fetch(`${base}/api/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Замена мыши',
      description: 'Не работает колесико мыши',
      category: 'hardware',
      priority: 'low'
    })
  });

  const response = await fetch(`${base}/api/tickets?category=network&search=wi-fi`);
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body.total).toBe(1);
  expect(body.items[0].title).toBe('Настройка Wi-Fi');
});

test('PATCH /api/tickets/:id/status запрещает возврат из resolved в new (HTTP 409)', async () => {
  const createRes = await fetch(`${base}/api/tickets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Обновить ПО',
      description: 'Требуется установка новой версии браузера',
      category: 'software',
      priority: 'medium'
    })
  });
  const { ticket } = await createRes.json();

  await fetch(`${base}/api/tickets/${ticket.id}/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'resolved' })
  });

  const invalidRes = await fetch(`${base}/api/tickets/${ticket.id}/status`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'new' })
  });
  expect(invalidRes.status).toBe(409);
});
