from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


def main():
    package_dir = Path(__file__).resolve().parent
    skill = package_dir / 'standup-elf' / 'SKILL.md'
    archive = package_dir / 'dist' / 'standup-elf.zip'

    if not skill.is_file():
        raise SystemExit(f'Missing skill: {skill}')

    archive.parent.mkdir(exist_ok=True)
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as bundle:
        bundle.write(skill, 'SKILL.md')
    print(archive)


if __name__ == '__main__':
    main()
