from phycit.cli import main


def test_unrecognised_input_exits_with_error(capsys):
    code = main(["not-a-link"])
    assert code == 1
    assert "not recognised" in capsys.readouterr().err


def test_version_flag(capsys):
    try:
        main(["--version"])
    except SystemExit as exc:
        assert exc.code == 0
    assert "0.1.0" in capsys.readouterr().out
