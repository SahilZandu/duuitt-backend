import { CustomerMiddleware } from './customer.middleware';

describe('CustomerMiddleware', () => {
  it('should be defined', () => {
    expect(new CustomerMiddleware()).toBeDefined();
  });
});
