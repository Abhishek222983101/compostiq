.PHONY: test
# Native safety tests (no hardware, no PlatformIO needed): make -C firmware test
test:
	node ../tools/gen-safety-vectors.mjs
	g++ -std=c++17 -Wall -Wextra -O1 -o /tmp/ciq_test_safety test/test_safety.cpp lib/safety/safety.cpp
	/tmp/ciq_test_safety
