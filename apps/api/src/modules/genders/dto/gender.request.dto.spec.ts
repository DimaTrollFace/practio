import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateGenderRequestDto } from './create-gender.request.dto';
import { UpdateGenderRequestDto } from './update-gender.request.dto';

async function invalidFields(
  dto: typeof CreateGenderRequestDto | typeof UpdateGenderRequestDto,
  body: Record<string, unknown>,
) {
  const errors = await validate(plainToInstance(dto, body));
  return errors.map((error) => error.property);
}

describe('CreateGenderRequestDto', () => {
  it('trims the name before checking it', async () => {
    const dto = plainToInstance(CreateGenderRequestDto, {
      name: ` ${'a'.repeat(50)} `,
    });

    expect(dto.name).toBe('a'.repeat(50));
    await expect(validate(dto)).resolves.toEqual([]);
  });

  it.each([undefined, null, '  ', 'a'.repeat(51), 7])(
    'rejects name = %j',
    async (name) => {
      await expect(
        invalidFields(CreateGenderRequestDto, { name }),
      ).resolves.toEqual(['name']);
    },
  );
});

describe('UpdateGenderRequestDto', () => {
  it('accepts an empty body', async () => {
    await expect(invalidFields(UpdateGenderRequestDto, {})).resolves.toEqual(
      [],
    );
  });

  it.each([null, '  ', 'a'.repeat(51)])('rejects name = %j', async (name) => {
    await expect(
      invalidFields(UpdateGenderRequestDto, { name }),
    ).resolves.toEqual(['name']);
  });
});
