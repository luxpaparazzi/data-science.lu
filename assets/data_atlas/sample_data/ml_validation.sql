CREATE TABLE validation(p REAL, actual INTEGER);
INSERT INTO validation VALUES (.95,1),(.85,0),(.80,1),(.65,1),(.60,0),(.40,1),(.35,0),(.20,1),(.15,0),(.05,0);
CREATE VIEW scores AS SELECT actual, p>=0.80 AS pred FROM validation;
