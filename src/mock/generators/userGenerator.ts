// @ts-ignore
import faker from 'faker';
import { User, UserPreferences } from '../schemas/user.schema.js';

export class UserGenerator {
  static generateUserPreferences(): UserPreferences {
    return {
      theme: faker.helpers.arrayElement(['light', 'dark', 'auto']),
      currency: faker.helpers.arrayElement(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']),
      notifications: {
        email: faker.datatype.boolean({ probability: 0.8 }),
        push: faker.datatype.boolean({ probability: 0.7 }),
        priceAlerts: faker.datatype.boolean({ probability: 0.9 }),
        portfolioUpdates: faker.datatype.boolean({ probability: 0.85 }),
      },
      riskTolerance: faker.helpers.arrayElement(['conservative', 'moderate', 'aggressive']),
      investmentGoals: faker.helpers.arrayElements([
        'retirement',
        'wealth_building',
        'income_generation',
        'capital_preservation',
        'speculation'
      ], { min: 1, max: 3 }),
    };
  }

  static generateUser(overrides: Partial<User> = {}): User {
    const createdAt = faker.date.past({ years: 2 });
    const updatedAt = faker.date.between({ from: createdAt, to: new Date() });
    const lastLoginAt = faker.datatype.boolean({ probability: 0.8 }) 
      ? faker.date.between({ from: updatedAt, to: new Date() })
      : undefined;

    return {
      userId: faker.string.uuid(),
      email: faker.internet.email(),
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      dateOfBirth: faker.datatype.boolean({ probability: 0.7 })
        ? faker.date.birthdate({ min: 18, max: 80, mode: 'age' })
        : undefined,
      phone: faker.datatype.boolean({ probability: 0.6 })
        ? faker.phone.number()
        : undefined,
      address: faker.datatype.boolean({ probability: 0.8 })
        ? {
            street: faker.location.streetAddress(),
            city: faker.location.city(),
            state: faker.location.state({ abbreviated: true }),
            zipCode: faker.location.zipCode(),
            country: faker.helpers.arrayElement(['US', 'CA', 'GB', 'AU']),
          }
        : undefined,
      preferences: this.generateUserPreferences(),
      accountType: faker.helpers.weightedArrayElement([
        { weight: 60, value: 'basic' },
        { weight: 30, value: 'premium' },
        { weight: 10, value: 'professional' }
      ]),
      createdAt,
      updatedAt,
      lastLoginAt,
      isActive: faker.datatype.boolean({ probability: 0.95 }),
      verificationStatus: faker.helpers.weightedArrayElement([
        { weight: 85, value: 'verified' },
        { weight: 10, value: 'pending' },
        { weight: 5, value: 'suspended' }
      ]),
      ...overrides,
    };
  }

  static generateUsers(count: number): User[] {
    return Array.from({ length: count }, () => this.generateUser());
  }

  static generateTestUser(): User {
    return this.generateUser({
      email: 'test.user@example.com',
      firstName: 'Test',
      lastName: 'User',
      verificationStatus: 'verified',
      accountType: 'premium',
      isActive: true,
      preferences: {
        theme: 'dark',
        currency: 'USD',
        notifications: {
          email: true,
          push: true,
          priceAlerts: true,
          portfolioUpdates: true,
        },
        riskTolerance: 'moderate',
        investmentGoals: ['wealth_building', 'retirement'],
      },
    });
  }
}